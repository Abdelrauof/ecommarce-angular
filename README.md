# FreshCart E-Commerce Storefront

An Angular 21 e-commerce web application integrated with the Route E-Commerce API (`https://ecommerce.routemisr.com/api/v1`).

## Features

- **Authentication & Access Control:** Register, Sign In, Forgot / Verify Code / Reset Password, Update Profile (`PUT /users/updateMe/`), Change Password (`PUT /users/changeMyPassword`), Token Verification (`GET /auth/verifyToken`), and Auth Guards requiring sign-in before adding to cart/wishlist, viewing `/profile` or `/settings`, checking out, or placing orders.
- **Profile & Settings:** Dedicated `/profile` and `/profile/addresses` pages for account summary, personal info, and Saved Addresses CRUD, plus `/settings` (`/profile/settings`) for password security, session verification, and preferences.
- **Catalog & Details:** Home storefront with carousel, categories track, deals, featured filter tabs, and brands strip; dedicated Products, Product Details (gallery, info & specs tab, reviews tab with rating breakdown & CRUD, shipping & returns tab, Buy Now, Share, Compare, and related items), Categories, Category Details (with subcategories), Subcategory Details, Brands, and Brand Details pages.
- **Cart, Wishlist, Checkout & Orders:** Display, add, update quantity, remove item, clear cart (`DELETE /cart`), apply coupon (`PUT /api/v2/cart/applyCoupon`), wishlist operations, saved address checkout, Cash on Delivery, Stripe Online Checkout, and Order History (`/orders` & `/allorders`).

## Development

```bash
npm install
npm start
```

Open `http://localhost:4200`. Build for production with:

```bash
npm run build
```
