import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { SavedAddress } from '../../core/models/address.model';
import { AddressService } from '../../core/services/address.service';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, RouterLinkActive],
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.css',
})
export class ProfilePageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  readonly addressService = inject(AddressService);
  readonly orderService = inject(OrderService);
  readonly wishlist = inject(WishlistService);
  private readonly toast = inject(ToastService);

  readonly activeSection = signal<'overview' | 'addresses'>('overview');
  readonly profileBusy = signal(false);
  readonly addressBusy = signal(false);
  readonly loadingAddresses = signal(true);
  readonly inspectedAddress = signal<SavedAddress | null>(null);
  readonly profileError = signal('');
  readonly addressError = signal('');

  readonly profileForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],
  });

  readonly addressForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],
    details: ['', [Validators.required, Validators.minLength(4)]],
  });

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      this.activeSection.set(data['section'] === 'addresses' ? 'addresses' : 'overview');
    });

    const user = this.auth.user();
    if (user) {
      this.profileForm.patchValue({
        name: user.name ?? '',
        email: user.email ?? '',
        phone: user.phone ?? '',
      });
    }

    void Promise.all([
      this.loadAddresses(),
      this.orderService.fetchUserOrders().catch(() => []),
      this.wishlist.fetchWishlist().catch(() => []),
    ]);
  }

  async loadAddresses(): Promise<void> {
    this.loadingAddresses.set(true);
    this.addressError.set('');
    try {
      await this.addressService.fetchAddresses();
    } catch (err) {
      this.addressError.set(extractApiError(err, 'Could not load saved addresses.'));
    } finally {
      this.loadingAddresses.set(false);
    }
  }

  async saveProfile(): Promise<void> {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.profileError.set('');
    this.profileBusy.set(true);
    try {
      await this.auth.updateProfile(this.profileForm.getRawValue());
      this.toast.success('Profile updated successfully.');
    } catch (err) {
      this.profileError.set(extractApiError(err, 'Could not update profile.'));
    } finally {
      this.profileBusy.set(false);
    }
  }

  async createAddress(): Promise<void> {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }

    this.addressError.set('');
    this.addressBusy.set(true);
    try {
      await this.addressService.addAddress(this.addressForm.getRawValue());
      this.addressForm.reset();
      this.toast.success('Address added to your profile.');
    } catch (err) {
      this.addressError.set(extractApiError(err, 'Could not add address.'));
    } finally {
      this.addressBusy.set(false);
    }
  }

  async inspectAddress(id: string): Promise<void> {
    try {
      this.inspectedAddress.set(await this.addressService.fetchAddressById(id));
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not load address details.'));
    }
  }

  async deleteAddress(id: string): Promise<void> {
    try {
      await this.addressService.removeAddress(id);
      if (this.inspectedAddress()?._id === id) {
        this.inspectedAddress.set(null);
      }
      this.toast.info('Address deleted.');
    } catch (err) {
      this.toast.error(extractApiError(err, 'Could not delete address.'));
    }
  }
}
