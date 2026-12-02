import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { extractApiError } from '../../core/utils/http-error.util';
import { readJsonStorage, writeJsonStorage } from '../../core/utils/storage.util';

interface UserPreferences {
  orderEmails: boolean;
  promoAlerts: boolean;
  defaultPayment: 'cash' | 'online';
}

const PREF_KEY = 'fc_user_prefs';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const next = group.get('password')?.value;
  const confirm = group.get('rePassword')?.value;
  return next && confirm && next !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, RouterLinkActive],
  templateUrl: './settings-page.component.html',
  styleUrl: './settings-page.component.css',
})
export class SettingsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly wishlist = inject(WishlistService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly passwordBusy = signal(false);
  readonly tokenBusy = signal(false);
  readonly passwordError = signal('');
  readonly passwordSuccess = signal('');
  readonly sessionStatus = signal('');

  prefs: UserPreferences = readJsonStorage<UserPreferences>(PREF_KEY) ?? {
    orderEmails: true,
    promoAlerts: false,
    defaultPayment: 'cash',
  };

  readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rePassword: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  ngOnInit(): void {
    this.sessionStatus.set(this.auth.isLoggedIn() ? 'Active authenticated session' : '');
  }

  async submitPassword(): Promise<void> {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.passwordError.set('');
    this.passwordSuccess.set('');
    this.passwordBusy.set(true);
    try {
      await this.auth.changePassword(this.passwordForm.getRawValue());
      this.passwordForm.reset();
      this.passwordSuccess.set('Password updated successfully.');
      this.toast.success('Your password has been updated.');
    } catch (err) {
      this.passwordError.set(extractApiError(err, 'Could not change password.'));
    } finally {
      this.passwordBusy.set(false);
    }
  }

  async checkToken(): Promise<void> {
    this.tokenBusy.set(true);
    try {
      const ok = await this.auth.verifySession();
      if (ok) {
        this.sessionStatus.set('Token verified with server');
        this.toast.success('Your session token is valid.');
      } else {
        this.toast.error('Session expired. Please sign in again.');
        await this.router.navigate(['/login']);
      }
    } finally {
      this.tokenBusy.set(false);
    }
  }

  savePreferences(): void {
    writeJsonStorage(PREF_KEY, this.prefs);
    this.toast.success('Preferences saved.');
  }

  signOut(): void {
    this.auth.logout();
    this.cart.resetLocalAfterLogout();
    this.wishlist.resetLocalAfterLogout();
    this.toast.info('Signed out successfully.');
    void this.router.navigate(['/']);
  }
}
