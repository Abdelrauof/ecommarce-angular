import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1, API_V2 } from '../config/api.config';
import { CartEntry, CartEnvelope, CartSnapshot } from '../models/cart.model';
import { CatalogProduct } from '../models/catalog.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly entries = signal<CartEntry[]>([]);
  readonly cartId = signal<string | null>(null);
  readonly discountedTotal = signal<number | null>(null);

  readonly itemCount = computed(() => this.entries().reduce((sum, item) => sum + item.count, 0));
  readonly subtotal = computed(() =>
    this.entries().reduce((sum, item) => sum + this.unitPrice(item) * item.count, 0),
  );
  readonly finalTotal = computed(() => this.discountedTotal() ?? this.subtotal());

  unitPrice(entry: CartEntry): number {
    if (typeof entry.price === 'number' && Number.isFinite(entry.price)) {
      return entry.price;
    }
    return entry.product.priceAfterDiscount ?? entry.product.price ?? 0;
  }

  lineAmount(entry: CartEntry): number {
    return this.unitPrice(entry) * entry.count;
  }

  async fetchCart(): Promise<CartEntry[]> {
    if (!this.auth.isLoggedIn()) {
      this.resetLocalAfterLogout();
      return [];
    }
    try {
      const res = await firstValueFrom(this.http.get<CartEnvelope>(`${API_V1}/cart`));
      this.applySnapshot(res.data);
      return this.entries();
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'status' in err && (err as { status: number }).status === 404) {
        this.resetLocalAfterLogout();
        return [];
      }
      throw err;
    }
  }

  async addProduct(product: CatalogProduct, quantity = 1): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to add products to your cart.');
    }

    const qty = Math.max(1, quantity);
    const existing = this.entries().find((line) => line.product._id === product._id);

    if (existing) {
      const res = await firstValueFrom(
        this.http.put<CartEnvelope>(`${API_V1}/cart/${encodeURIComponent(product._id)}`, {
          count: existing.count + qty,
        }),
      );
      this.applySnapshot(res.data);
      return;
    }

    const postRes = await firstValueFrom(
      this.http.post<CartEnvelope>(`${API_V1}/cart`, { productId: product._id }),
    );
    if (qty > 1) {
      const putRes = await firstValueFrom(
        this.http.put<CartEnvelope>(`${API_V1}/cart/${encodeURIComponent(product._id)}`, {
          count: qty,
        }),
      );
      this.applySnapshot(putRes.data);
    } else {
      await this.hydrateSnapshotOrFetch(postRes.data);
    }
  }

  async updateCount(productId: string, count: number): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to update your cart.');
    }
    if (count < 1) {
      return this.removeItem(productId);
    }

    const res = await firstValueFrom(
      this.http.put<CartEnvelope>(`${API_V1}/cart/${encodeURIComponent(productId)}`, { count }),
    );
    this.applySnapshot(res.data);
  }

  async removeItem(productId: string): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to update your cart.');
    }

    const res = await firstValueFrom(
      this.http.delete<CartEnvelope>(`${API_V1}/cart/${encodeURIComponent(productId)}`),
    );
    this.applySnapshot(res.data);
  }

  async clearCart(): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to clear your cart.');
    }

    await firstValueFrom(this.http.delete(`${API_V1}/cart`));
    this.resetLocalAfterLogout();
  }

  async applyCoupon(couponName: string): Promise<number> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to apply a coupon.');
    }

    const res = await firstValueFrom(
      this.http.put<CartEnvelope>(`${API_V2}/cart/applyCoupon`, {
        couponName: couponName.trim(),
      }),
    );
    this.applySnapshot(res.data);
    return res.data.totalAfterDiscount ?? res.data.totalCartPrice;
  }

  resetLocalAfterLogout(): void {
    this.cartId.set(null);
    this.discountedTotal.set(null);
    this.entries.set([]);
  }

  clearAfterOrder(): void {
    this.resetLocalAfterLogout();
  }

  private async hydrateSnapshotOrFetch(snapshot: CartSnapshot): Promise<void> {
    const hasUnpopulatedProduct = snapshot.products?.some((line) => typeof line.product === 'string');
    if (hasUnpopulatedProduct) {
      await this.fetchCart();
      return;
    }
    this.applySnapshot(snapshot);
  }

  private applySnapshot(snapshot: CartSnapshot): void {
    this.cartId.set(snapshot._id ?? null);
    this.discountedTotal.set(
      typeof snapshot.totalAfterDiscount === 'number' ? snapshot.totalAfterDiscount : null,
    );
    this.entries.set(
      (snapshot.products ?? []).filter((line) => line.product && typeof line.product === 'object'),
    );
  }
}
