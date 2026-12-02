import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.css',
})
export class CartPageComponent implements OnInit {
  readonly cart = inject(CartService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly mutatingId = signal<string | null>(null);
  readonly clearing = signal(false);
  readonly couponBusy = signal(false);
  readonly errorMsg = signal('');
  readonly couponError = signal('');
  couponCode = '';

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loading.set(true);
      void this.cart
        .fetchCart()
        .catch((err) => this.errorMsg.set(extractApiError(err, 'Could not load your cart.')))
        .finally(() => this.loading.set(false));
    }
  }

  async changeCount(productId: string, nextCount: number): Promise<void> {
    this.mutatingId.set(productId);
    this.errorMsg.set('');
    try {
      await this.cart.updateCount(productId, nextCount);
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not update item quantity.'));
    } finally {
      this.mutatingId.set(null);
    }
  }

  async removeItem(productId: string): Promise<void> {
    this.mutatingId.set(productId);
    this.errorMsg.set('');
    try {
      await this.cart.removeItem(productId);
      this.toast.info('Item removed from cart.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not remove item.'));
    } finally {
      this.mutatingId.set(null);
    }
  }

  async clearAll(): Promise<void> {
    this.clearing.set(true);
    this.errorMsg.set('');
    try {
      await this.cart.clearCart();
      this.toast.info('Your shopping cart has been cleared.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not clear your cart.'));
    } finally {
      this.clearing.set(false);
    }
  }

  async redeemCoupon(): Promise<void> {
    const code = this.couponCode.trim();
    if (!code) return;

    if (!this.auth.isLoggedIn()) {
      this.couponError.set('Please sign in first to apply a coupon code.');
      return;
    }

    this.couponError.set('');
    this.couponBusy.set(true);
    try {
      await this.cart.applyCoupon(code);
      this.toast.success(`Coupon "${code}" applied!`);
      this.couponCode = '';
    } catch (err) {
      this.couponError.set(extractApiError(err, 'Invalid or expired coupon code.'));
    } finally {
      this.couponBusy.set(false);
    }
  }
}
