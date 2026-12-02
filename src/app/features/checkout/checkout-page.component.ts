import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SavedAddress } from '../../core/models/address.model';
import { PaymentKind } from '../../core/models/order.model';
import { AddressService } from '../../core/services/address.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { readJsonStorage } from '../../core/utils/storage.util';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './checkout-page.component.html',
  styleUrl: './checkout-page.component.css',
})
export class CheckoutPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly cart = inject(CartService);
  readonly auth = inject(AuthService);
  readonly addressService = inject(AddressService);
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMsg = signal('');
  readonly selectedAddressId = signal<string | null>(null);
  readonly paymentMethod = signal<PaymentKind>(
    readJsonStorage<{ defaultPayment?: PaymentKind }>('fc_user_prefs')?.defaultPayment ?? 'cash',
  );

  readonly form = this.fb.nonNullable.group({
    addressLabel: ['Home'],
    city: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],
    details: ['', [Validators.required, Validators.minLength(5)]],
    saveAddress: [false],
  });

  ngOnInit(): void {
    if (!this.cart.entries().length && !this.auth.isLoggedIn()) {
      void this.router.navigate(['/cart']);
      return;
    }

    if (this.auth.isLoggedIn()) {
      this.loading.set(true);
      void Promise.all([
        this.cart.fetchCart(),
        this.addressService.fetchAddresses().catch(() => [] as SavedAddress[]),
      ])
        .then(([items, addresses]) => {
          if (!items.length) {
            void this.router.navigate(['/cart']);
            return;
          }
          if (addresses.length > 0) {
            this.pickSavedAddress(addresses[0]);
          }
        })
        .catch((err) => this.errorMsg.set(extractApiError(err, 'Could not load checkout data.')))
        .finally(() => this.loading.set(false));
    }
  }

  pickSavedAddress(addr: SavedAddress): void {
    this.selectedAddressId.set(addr._id);
    this.form.patchValue({
      city: addr.city,
      phone: addr.phone,
      details: addr.details,
      saveAddress: false,
    });
  }

  useNewAddress(): void {
    this.selectedAddressId.set(null);
    this.form.patchValue({
      city: '',
      phone: '',
      details: '',
    });
  }

  async submitOrder(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { addressLabel, city, phone, details, saveAddress } = this.form.getRawValue();
    const shippingAddress = { city: city.trim(), phone: phone.trim(), details: details.trim() };

    this.errorMsg.set('');
    this.submitting.set(true);

    try {
      if (this.auth.isLoggedIn() && saveAddress && !this.selectedAddressId()) {
        await this.addressService
          .addAddress({
            name: addressLabel.trim() || 'Default',
            ...shippingAddress,
          })
          .catch(() => {
            // Non-blocking: order placement continues even if address bookmark fails.
          });
      }

      if (this.paymentMethod() === 'online') {
        const stripeUrl = await this.orderService.startOnlineCheckout(shippingAddress);
        window.location.assign(stripeUrl);
        return;
      }

      await this.orderService.placeCashOrder(shippingAddress);
      this.toast.success('Order placed successfully!');
      await this.router.navigate(['/orders']);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not complete your order.'));
    } finally {
      this.submitting.set(false);
    }
  }
}
