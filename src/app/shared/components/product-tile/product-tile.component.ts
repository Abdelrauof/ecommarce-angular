import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogProduct } from '../../../core/models/catalog.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { CompareService } from '../../../core/services/compare.service';
import { ToastService } from '../../../core/services/toast.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { extractApiError } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-product-tile',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './product-tile.component.html',
  styleUrl: './product-tile.component.css',
})
export class ProductTileComponent {
  readonly product = input.required<CatalogProduct>();
  readonly eagerImage = input(false);

  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly wishlist = inject(WishlistService);
  private readonly compare = inject(CompareService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly busy = signal(false);
  readonly quickViewOpen = signal(false);

  readonly inWishlist = computed(() => this.wishlist.hasProduct(this.product()._id));
  readonly inCompare = computed(() => this.compare.isSelected(this.product()._id));

  readonly discountPercent = computed(() => {
    const item = this.product();
    if (!item.priceAfterDiscount || item.priceAfterDiscount >= item.price) return 0;
    return Math.round(((item.price - item.priceAfterDiscount) / item.price) * 100);
  });

  readonly effectivePrice = computed(
    () => this.product().priceAfterDiscount ?? this.product().price,
  );

  private ensureSignedIn(actionLabel: string): boolean {
    if (this.auth.isLoggedIn()) return true;
    this.quickViewOpen.set(false);
    this.toast.info(`Please sign in first to ${actionLabel}.`);
    void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
    return false;
  }

  async onAddToCart(event: Event): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    if (!this.ensureSignedIn('add items to your cart')) return;

    this.busy.set(true);
    try {
      await this.cart.addProduct(this.product(), 1);
      this.toast.success(`Added "${this.product().title}" to your cart.`);
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not add product to cart.'));
    } finally {
      this.busy.set(false);
    }
  }

  async onToggleWishlist(event: Event): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    if (!this.ensureSignedIn('save items to your wishlist')) return;

    this.busy.set(true);
    try {
      const added = await this.wishlist.toggleProduct(this.product());
      this.toast.success(added ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not update your wishlist.'));
    } finally {
      this.busy.set(false);
    }
  }

  onToggleCompare(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const outcome = this.compare.toggle(this.product());
    if (outcome === 'added') {
      this.toast.info('Added to product comparison.');
    } else if (outcome === 'removed') {
      this.toast.info('Removed from comparison.');
    } else {
      this.toast.error('You can compare up to 4 products at once.');
    }
  }

  openQuickView(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.quickViewOpen.set(true);
  }

  closeQuickView(): void {
    this.quickViewOpen.set(false);
  }
}
