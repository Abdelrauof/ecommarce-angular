import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1 } from '../config/api.config';
import { ListEnvelope } from '../models/api.model';
import { CatalogProduct } from '../models/catalog.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly items = signal<CatalogProduct[]>([]);
  readonly count = computed(() => this.items().length);
  readonly itemIds = computed(() => new Set(this.items().map((p) => p._id)));

  hasProduct(productId: string): boolean {
    return this.itemIds().has(productId);
  }

  async fetchWishlist(): Promise<CatalogProduct[]> {
    if (!this.auth.isLoggedIn()) {
      this.items.set([]);
      return [];
    }
    const res = await firstValueFrom(this.http.get<ListEnvelope<CatalogProduct>>(`${API_V1}/wishlist`));
    this.items.set(res.data ?? []);
    return this.items();
  }

  async addProduct(product: CatalogProduct): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to add products to your wishlist.');
    }
    if (this.hasProduct(product._id)) return;

    const previous = this.items();
    this.items.set([...previous, product]);
    try {
      await firstValueFrom(
        this.http.post<{ status: string; data: string[] }>(`${API_V1}/wishlist`, {
          productId: product._id,
        }),
      );
      await this.fetchWishlist();
    } catch (err) {
      this.items.set(previous);
      throw err;
    }
  }

  async removeProduct(productId: string): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to update your wishlist.');
    }

    const previous = this.items();
    this.items.set(previous.filter((item) => item._id !== productId));
    try {
      await firstValueFrom(
        this.http.delete<{ status: string; data: string[] }>(
          `${API_V1}/wishlist/${encodeURIComponent(productId)}`,
        ),
      );
      await this.fetchWishlist();
    } catch (err) {
      this.items.set(previous);
      throw err;
    }
  }

  async toggleProduct(product: CatalogProduct): Promise<boolean> {
    if (!this.auth.isLoggedIn()) {
      throw new Error('Please sign in first to manage your wishlist.');
    }
    if (this.hasProduct(product._id)) {
      await this.removeProduct(product._id);
      return false;
    }
    await this.addProduct(product);
    return true;
  }

  resetLocalAfterLogout(): void {
    this.items.set([]);
  }
}
