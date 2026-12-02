import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogProduct } from '../../core/models/catalog.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-wishlist-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './wishlist-page.component.html',
  styleUrl: './wishlist-page.component.css',
})
export class WishlistPageComponent implements OnInit {
  readonly wishlist = inject(WishlistService);
  private readonly cart = inject(CartService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly errorMsg = signal('');

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loading.set(true);
      void this.wishlist
        .fetchWishlist()
        .catch((err) => this.errorMsg.set(extractApiError(err, 'Could not load wishlist.')))
        .finally(() => this.loading.set(false));
    }
  }

  async removeItem(productId: string): Promise<void> {
    this.busyId.set(productId);
    try {
      await this.wishlist.removeProduct(productId);
      this.toast.info('Removed from wishlist.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not remove item.'));
    } finally {
      this.busyId.set(null);
    }
  }

  async moveToCart(product: CatalogProduct): Promise<void> {
    this.busyId.set(product._id);
    try {
      await this.cart.addProduct(product, 1);
      this.toast.success(`Added "${product.title}" to cart.`);
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not add item to cart.'));
    } finally {
      this.busyId.set(null);
    }
  }
}
