import { Routes } from '@angular/router';
import { guestOnlyGuard, requireAuthGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-page.component').then((m) => m.HomePageComponent),
    title: 'FreshCart — Home',
  },
  { path: 'home', redirectTo: '', pathMatch: 'full' },
  {
    path: 'products',
    loadComponent: () =>
      import('./features/products/products-page.component').then((m) => m.ProductsPageComponent),
    title: 'Products — FreshCart',
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./features/product-details/product-details-page.component').then(
        (m) => m.ProductDetailsPageComponent,
      ),
    title: 'Product Details — FreshCart',
  },
  {
    path: 'categories',
    loadComponent: () =>
      import('./features/categories/categories-page.component').then(
        (m) => m.CategoriesPageComponent,
      ),
    title: 'Categories — FreshCart',
  },
  {
    path: 'categories/:id',
    loadComponent: () =>
      import('./features/category-details/category-details-page.component').then(
        (m) => m.CategoryDetailsPageComponent,
      ),
    title: 'Category Details — FreshCart',
  },
  {
    path: 'subcategories/:id',
    loadComponent: () =>
      import('./features/subcategory-details/subcategory-details-page.component').then(
        (m) => m.SubcategoryDetailsPageComponent,
      ),
    title: 'Subcategory — FreshCart',
  },
  {
    path: 'brands',
    loadComponent: () =>
      import('./features/brands/brands-page.component').then((m) => m.BrandsPageComponent),
    title: 'Brands — FreshCart',
  },
  {
    path: 'brands/:id',
    loadComponent: () =>
      import('./features/brand-details/brand-details-page.component').then(
        (m) => m.BrandDetailsPageComponent,
      ),
    title: 'Brand Details — FreshCart',
  },
  {
    path: 'cart',
    loadComponent: () =>
      import('./features/cart/cart-page.component').then((m) => m.CartPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Shopping Cart — FreshCart',
  },
  {
    path: 'wishlist',
    loadComponent: () =>
      import('./features/wishlist/wishlist-page.component').then((m) => m.WishlistPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Wishlist — FreshCart',
  },
  {
    path: 'checkout',
    loadComponent: () =>
      import('./features/checkout/checkout-page.component').then((m) => m.CheckoutPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Checkout — FreshCart',
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./features/orders/orders-page.component').then((m) => m.OrdersPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Your Orders — FreshCart',
  },
  {
    path: 'allorders',
    loadComponent: () =>
      import('./features/orders/orders-page.component').then((m) => m.OrdersPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Your Orders — FreshCart',
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/profile-page.component').then((m) => m.ProfilePageComponent),
    canActivate: [requireAuthGuard],
    data: { section: 'overview' },
    title: 'My Profile — FreshCart',
  },
  {
    path: 'profile/addresses',
    loadComponent: () =>
      import('./features/profile/profile-page.component').then((m) => m.ProfilePageComponent),
    canActivate: [requireAuthGuard],
    data: { section: 'addresses' },
    title: 'Saved Addresses — FreshCart',
  },
  {
    path: 'profile/orders',
    loadComponent: () =>
      import('./features/orders/orders-page.component').then((m) => m.OrdersPageComponent),
    canActivate: [requireAuthGuard],
    title: 'My Orders — FreshCart',
  },
  {
    path: 'profile/settings',
    loadComponent: () =>
      import('./features/settings/settings-page.component').then((m) => m.SettingsPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Settings — FreshCart',
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings-page.component').then((m) => m.SettingsPageComponent),
    canActivate: [requireAuthGuard],
    title: 'Settings — FreshCart',
  },
  { path: 'account', redirectTo: 'profile', pathMatch: 'full' },
  {
    path: 'change-password',
    loadComponent: () =>
      import('./features/auth/change-password-page.component').then(
        (m) => m.ChangePasswordPageComponent,
      ),
    canActivate: [requireAuthGuard],
    title: 'Change Password — FreshCart',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
    canActivate: [guestOnlyGuard],
    title: 'Sign In — FreshCart',
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent),
    canActivate: [guestOnlyGuard],
    title: 'Create Account — FreshCart',
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password-page.component').then(
        (m) => m.ForgotPasswordPageComponent,
      ),
    data: { step: 'request' },
    title: 'Forgot Password — FreshCart',
  },
  {
    path: 'verify-reset-code',
    loadComponent: () =>
      import('./features/auth/forgot-password-page.component').then(
        (m) => m.ForgotPasswordPageComponent,
      ),
    data: { step: 'verify' },
    title: 'Verify Reset Code — FreshCart',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/forgot-password-page.component').then(
        (m) => m.ForgotPasswordPageComponent,
      ),
    data: { step: 'reset' },
    title: 'Reset Password — FreshCart',
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./features/contact/contact-page.component').then((m) => m.ContactPageComponent),
    title: 'Contact Us — FreshCart',
  },
  { path: '**', redirectTo: '' },
];
