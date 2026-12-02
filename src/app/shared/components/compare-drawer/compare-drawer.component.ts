import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogProduct } from '../../../core/models/catalog.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { CompareService } from '../../../core/services/compare.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractApiError } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-compare-drawer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './compare-drawer.component.html',
  styleUrl: './compare-drawer.component.css',
})
export class CompareDrawerComponent {
  readonly compare = inject(CompareService);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  async addToCart(product: CatalogProduct): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      this.compare.drawerOpen.set(false);
      this.toast.info('Please sign in first to add items to your cart.');
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    try {
      await this.cart.addProduct(product, 1);
      this.toast.success(`Added "${product.title}" to cart.`);
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not add product to cart.'));
    }
  }
}
