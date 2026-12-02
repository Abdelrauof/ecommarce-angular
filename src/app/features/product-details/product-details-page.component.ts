import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CatalogProduct } from '../../core/models/catalog.model';
import { ProductReview } from '../../core/models/review.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CatalogService } from '../../core/services/catalog.service';
import { CompareService } from '../../core/services/compare.service';
import { ReviewService } from '../../core/services/review.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { ProductTileComponent } from '../../shared/components/product-tile/product-tile.component';

type DetailTab = 'details' | 'reviews' | 'shipping';

@Component({
  selector: 'app-product-details-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink, ProductTileComponent],
  templateUrl: './product-details-page.component.html',
  styleUrl: './product-details-page.component.css',
})
export class ProductDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  readonly wishlist = inject(WishlistService);
  readonly compare = inject(CompareService);
  private readonly reviewsApi = inject(ReviewService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly product = signal<CatalogProduct | null>(null);
  readonly activeImage = signal('');
  readonly activeTab = signal<DetailTab>('details');
  readonly quantity = signal(1);
  readonly cartBusy = signal(false);
  readonly buyNowBusy = signal(false);
  readonly reviews = signal<ProductReview[]>([]);
  readonly related = signal<CatalogProduct[]>([]);
  readonly reviewBusy = signal(false);
  readonly editingReviewId = signal<string | null>(null);

  readonly reviewForm = this.fb.nonNullable.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    review: ['', [Validators.required, Validators.minLength(3)]],
  });

  readonly galleryImages = computed(() => {
    const item = this.product();
    if (!item) return [];
    return Array.from(new Set([item.imageCover, ...(item.images ?? [])].filter(Boolean)));
  });

  readonly effectivePrice = computed(() => {
    const item = this.product();
    return item ? (item.priceAfterDiscount ?? item.price) : 0;
  });

  readonly savingsAmount = computed(() => {
    const item = this.product();
    if (!item || !item.priceAfterDiscount || item.priceAfterDiscount >= item.price) return 0;
    return item.price - item.priceAfterDiscount;
  });

  readonly discountPercent = computed(() => {
    const item = this.product();
    if (!item || !this.savingsAmount()) return 0;
    return Math.round((this.savingsAmount() / item.price) * 100);
  });

  readonly totalSelectedPrice = computed(() => this.effectivePrice() * this.quantity());

  readonly ratingBreakdown = computed(() => {
    const revs = this.reviews();
    const total = revs.length;
    return [5, 4, 3, 2, 1].map((star) => {
      if (total > 0) {
        const count = revs.filter((r) => Math.round(r.rating) === star).length;
        return { star, percent: Math.round((count / total) * 100), count };
      }
      const avg = Math.round(this.product()?.ratingsAverage ?? 4);
      const fallback = star === avg ? 65 : Math.abs(star - avg) === 1 ? 20 : 5;
      return { star, percent: fallback, count: 0 };
    });
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        void this.loadProduct(id);
      }
    });
  }

  async loadProduct(id: string): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    this.quantity.set(1);
    this.activeTab.set('details');
    try {
      const item = await this.catalog.fetchProductById(id);
      this.product.set(item);
      this.activeImage.set(item.imageCover);

      const [revs, rel] = await Promise.all([
        this.reviewsApi.fetchProductReviews(id).catch(() => [] as ProductReview[]),
        item.category?._id
          ? this.catalog
              .fetchProducts({ categoryId: item.category._id, limit: 5 })
              .then((r) => r.data.filter((p) => p._id !== item._id).slice(0, 4))
              .catch(() => [] as CatalogProduct[])
          : Promise.resolve([] as CatalogProduct[]),
      ]);
      this.reviews.set(revs);
      this.related.set(rel);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Product could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  changeQty(delta: number): void {
    const maxStock = this.product()?.quantity ?? 99;
    this.quantity.update((qty) => Math.min(Math.max(1, qty + delta), Math.max(1, maxStock)));
  }

  private ensureAuthenticated(actionText: string): boolean {
    if (this.auth.isLoggedIn()) return true;
    this.toast.info(`Please sign in first to ${actionText}.`);
    void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
    return false;
  }

  async addToCart(): Promise<void> {
    const item = this.product();
    if (!item || !this.ensureAuthenticated('add items to your cart')) return;

    this.cartBusy.set(true);
    try {
      await this.cart.addProduct(item, this.quantity());
      this.toast.success(`Added ${this.quantity()} × "${item.title}" to cart.`);
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not add item to cart.'));
    } finally {
      this.cartBusy.set(false);
    }
  }

  async buyNow(): Promise<void> {
    const item = this.product();
    if (!item || !this.ensureAuthenticated('proceed to checkout')) return;

    this.buyNowBusy.set(true);
    try {
      await this.cart.addProduct(item, this.quantity());
      await this.router.navigate(['/checkout']);
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not proceed to checkout.'));
    } finally {
      this.buyNowBusy.set(false);
    }
  }

  async toggleWishlist(): Promise<void> {
    const item = this.product();
    if (!item || !this.ensureAuthenticated('save items to your wishlist')) return;

    try {
      const added = await this.wishlist.toggleProduct(item);
      this.toast.success(added ? 'Added to wishlist.' : 'Removed from wishlist.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not update wishlist.'));
    }
  }

  toggleCompare(): void {
    const item = this.product();
    if (!item) return;
    const outcome = this.compare.toggle(item);
    if (outcome === 'added') this.toast.info('Added to product comparison.');
    else if (outcome === 'removed') this.toast.info('Removed from comparison.');
    else this.toast.error('You can compare up to 4 products at once.');
  }

  async shareProduct(): Promise<void> {
    const url = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        this.toast.success('Product link copied to clipboard.');
        return;
      }
    } catch {
      // Fallback toast if clipboard API is unavailable.
    }
    this.toast.info('Share this product URL from your browser address bar.');
  }

  subcategoryNames(item: CatalogProduct): string {
    return item.subcategory?.map((s) => s.name).join(', ') || 'General';
  }

  isOwnReview(rev: ProductReview): boolean {
    const uid = this.auth.userId();
    return Boolean(uid && rev.user?._id === uid);
  }

  startEditReview(rev: ProductReview): void {
    this.editingReviewId.set(rev._id);
    this.reviewForm.patchValue({ rating: rev.rating, review: rev.review });
  }

  cancelEdit(): void {
    this.editingReviewId.set(null);
    this.reviewForm.reset({ rating: 5, review: '' });
  }

  async submitReview(): Promise<void> {
    const item = this.product();
    if (!item || this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    this.reviewBusy.set(true);
    const payload = this.reviewForm.getRawValue();
    try {
      const editId = this.editingReviewId();
      if (editId) {
        await this.reviewsApi.updateReview(editId, payload);
        this.toast.success('Review updated.');
      } else {
        await this.reviewsApi.createReview(item._id, payload);
        this.toast.success('Review published.');
      }
      this.cancelEdit();
      this.reviews.set(await this.reviewsApi.fetchProductReviews(item._id));
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not submit your review.'));
    } finally {
      this.reviewBusy.set(false);
    }
  }

  async removeReview(reviewId: string): Promise<void> {
    const item = this.product();
    if (!item) return;
    try {
      await this.reviewsApi.deleteReview(reviewId);
      this.reviews.update((list) => list.filter((r) => r._id !== reviewId));
      this.toast.info('Review deleted.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not delete review.'));
    }
  }
}
