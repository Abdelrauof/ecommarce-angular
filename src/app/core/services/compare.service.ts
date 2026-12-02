import { Injectable, computed, signal } from '@angular/core';
import { CatalogProduct } from '../models/catalog.model';

@Injectable({ providedIn: 'root' })
export class CompareService {
  readonly selected = signal<CatalogProduct[]>([]);
  readonly drawerOpen = signal(false);
  readonly count = computed(() => this.selected().length);

  isSelected(productId: string): boolean {
    return this.selected().some((item) => item._id === productId);
  }

  toggle(product: CatalogProduct): 'added' | 'removed' | 'limit' {
    if (this.isSelected(product._id)) {
      this.selected.update((items) => items.filter((item) => item._id !== product._id));
      return 'removed';
    }
    if (this.selected().length >= 4) {
      return 'limit';
    }
    this.selected.update((items) => [...items, product]);
    return 'added';
  }

  remove(productId: string): void {
    this.selected.update((items) => items.filter((item) => item._id !== productId));
  }

  clear(): void {
    this.selected.set([]);
    this.drawerOpen.set(false);
  }
}
