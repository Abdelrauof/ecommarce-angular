import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly wishlist = inject(WishlistService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal(false);
  readonly accountMenuOpen = signal(false);
  searchQuery = '';

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        void Promise.all([this.cart.fetchCart(), this.wishlist.fetchWishlist()]).catch(() => {
          // Handled cleanly if session expires via verifySession on startup.
        });
      }
    });
  }

  ngOnInit(): void {
    if (this.auth.token()) {
      void this.auth.verifySession().then((valid) => {
        if (!valid) {
          this.cart.resetLocalAfterLogout();
          this.wishlist.resetLocalAfterLogout();
        }
      });
    }
  }

  submitSearch(): void {
    const q = this.searchQuery.trim();
    this.mobileMenuOpen.set(false);
    void this.router.navigate(['/products'], {
      queryParams: q ? { keyword: q } : {},
    });
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  toggleAccountMenu(): void {
    this.accountMenuOpen.update((open) => !open);
  }

  closeMenus(): void {
    this.mobileMenuOpen.set(false);
    this.accountMenuOpen.set(false);
  }

  handleLogout(): void {
    this.auth.logout();
    this.cart.resetLocalAfterLogout();
    this.wishlist.resetLocalAfterLogout();
    this.closeMenus();
    this.toast.info('You have been signed out.');
    void this.router.navigate(['/']);
  }
}
