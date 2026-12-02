import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1 } from '../config/api.config';
import { ListEnvelope } from '../models/api.model';
import {
  CheckoutSessionResult,
  CustomerOrder,
  ShippingDetails,
} from '../models/order.model';
import { AuthService } from './auth.service';
import { CartService } from './cart.service';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);

  readonly orders = signal<CustomerOrder[]>([]);

  async fetchUserOrders(): Promise<CustomerOrder[]> {
    if (!this.auth.isLoggedIn()) {
      this.orders.set([]);
      return [];
    }

    const userId = this.auth.userId() ?? this.auth.user()?._id;
    if (!userId) {
      throw new Error('Could not resolve your account ID. Please sign in again.');
    }

    const res = await firstValueFrom(
      this.http.get<CustomerOrder[] | ListEnvelope<CustomerOrder>>(
        `${API_V1}/orders/user/${encodeURIComponent(userId)}`,
      ),
    );

    const list = Array.isArray(res) ? res : (res.data ?? []);
    const sorted = [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    this.orders.set(sorted);
    return sorted;
  }

  async fetchAllOrders(limit = 20): Promise<ListEnvelope<CustomerOrder>> {
    return firstValueFrom(
      this.http.get<ListEnvelope<CustomerOrder>>(`${API_V1}/orders/?limit=${limit}`),
    );
  }

  async placeCashOrder(shippingAddress: ShippingDetails): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to place an order.');
    }

    let activeCartId = this.cart.cartId();
    if (!activeCartId) {
      await this.cart.fetchCart();
      activeCartId = this.cart.cartId();
    }
    if (!activeCartId) {
      throw new Error('Your cart is empty. Add items before checking out.');
    }

    await firstValueFrom(
      this.http.post(`${API_V1}/orders/${encodeURIComponent(activeCartId)}`, { shippingAddress }),
    );
    this.cart.clearAfterOrder();
  }

  async startOnlineCheckout(shippingAddress: ShippingDetails): Promise<string> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to pay online.');
    }

    let activeCartId = this.cart.cartId();
    if (!activeCartId) {
      await this.cart.fetchCart();
      activeCartId = this.cart.cartId();
    }
    if (!activeCartId) {
      throw new Error('Your cart is empty. Add items before checking out.');
    }

    const returnUrl = window.location.origin;
    const res = await firstValueFrom(
      this.http.post<CheckoutSessionResult>(
        `${API_V1}/orders/checkout-session/${encodeURIComponent(activeCartId)}?url=${encodeURIComponent(returnUrl)}`,
        { shippingAddress },
      ),
    );

    const checkoutUrl = res.session?.url;
    if (!checkoutUrl) {
      throw new Error('Payment session did not return a checkout link.');
    }
    return checkoutUrl;
  }
}
