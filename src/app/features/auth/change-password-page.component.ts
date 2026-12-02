import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiError } from '../../core/utils/http-error.util';

function matchNewPassword(group: AbstractControl): ValidationErrors | null {
  const next = group.get('password')?.value;
  const confirm = group.get('rePassword')?.value;
  return next && confirm && next !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-change-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './change-password-page.component.html',
  styleUrl: './auth.css',
})
export class ChangePasswordPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly busy = signal(false);
  readonly errorMsg = signal('');
  readonly successMsg = signal('');

  readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rePassword: ['', [Validators.required]],
    },
    { validators: matchNewPassword },
  );

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMsg.set('');
    this.successMsg.set('');
    this.busy.set(true);
    try {
      await this.auth.changePassword(this.form.getRawValue());
      this.form.reset();
      this.successMsg.set('Your password has been updated successfully.');
      this.toast.success('Password updated.');
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not change your password.'));
    } finally {
      this.busy.set(false);
    }
  }
}
