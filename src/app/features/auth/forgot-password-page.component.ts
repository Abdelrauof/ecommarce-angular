import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { STORE_KEYS } from '../../core/config/api.config';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiError } from '../../core/utils/http-error.util';

type RecoveryStep = 'request' | 'verify' | 'reset';

@Component({
  selector: 'app-forgot-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password-page.component.html',
  styleUrl: './auth.css',
})
export class ForgotPasswordPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly step = signal<RecoveryStep>('request');
  readonly busy = signal(false);
  readonly errorMsg = signal('');
  readonly infoMsg = signal('');

  readonly emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly codeForm = this.fb.nonNullable.group({
    resetCode: ['', [Validators.required, Validators.minLength(4)]],
  });

  readonly resetForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  ngOnInit(): void {
    const savedEmail = sessionStorage.getItem(STORE_KEYS.resetEmail) ?? '';
    if (savedEmail) {
      this.emailForm.patchValue({ email: savedEmail });
      this.resetForm.patchValue({ email: savedEmail });
    }

    this.route.data.subscribe((data) => {
      const target = (data['step'] as RecoveryStep | undefined) ?? 'request';
      this.step.set(target);
      this.errorMsg.set('');
    });
  }

  async sendCode(): Promise<void> {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.errorMsg.set('');
    this.infoMsg.set('');
    this.busy.set(true);
    const email = this.emailForm.getRawValue().email.trim();
    try {
      await this.auth.requestResetCode(email);
      sessionStorage.setItem(STORE_KEYS.resetEmail, email);
      this.resetForm.patchValue({ email });
      this.infoMsg.set('Reset code sent! Check your email inbox.');
      this.toast.success('Verification code sent to your email.');
      await this.router.navigate(['/verify-reset-code']);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not send reset code.'));
    } finally {
      this.busy.set(false);
    }
  }

  async confirmCode(): Promise<void> {
    if (this.codeForm.invalid) {
      this.codeForm.markAllAsTouched();
      return;
    }

    this.errorMsg.set('');
    this.infoMsg.set('');
    this.busy.set(true);
    try {
      await this.auth.verifyResetCode(this.codeForm.getRawValue().resetCode.trim());
      this.toast.success('Reset code verified.');
      await this.router.navigate(['/reset-password']);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Invalid or expired reset code.'));
    } finally {
      this.busy.set(false);
    }
  }

  async updatePassword(): Promise<void> {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.errorMsg.set('');
    this.busy.set(true);
    const { email, newPassword } = this.resetForm.getRawValue();
    try {
      await this.auth.resetPassword(email.trim(), newPassword);
      sessionStorage.removeItem(STORE_KEYS.resetEmail);
      this.toast.success('Your password has been reset.');
      await this.router.navigate(['/']);
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not reset your password.'));
    } finally {
      this.busy.set(false);
    }
  }
}
