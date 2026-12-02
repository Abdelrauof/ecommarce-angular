import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-stack',
  standalone: true,
  template: `
    <div class="toast-region" aria-live="polite" aria-atomic="true">
      @for (item of toast.toasts(); track item.id) {
        <div class="toast-item" [class]="'toast-item tone-' + item.tone">
          <span>{{ item.text }}</span>
          <button type="button" (click)="toast.dismiss(item.id)" aria-label="Dismiss notification">
            &times;
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-region {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 1200;
        display: grid;
        gap: 10px;
        max-width: min(360px, calc(100vw - 32px));
      }
      .toast-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 15px;
        border-radius: 10px;
        background: #0f172a;
        color: #fff;
        font-size: 0.86rem;
        font-weight: 500;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.22);
      }
      .toast-item.tone-success {
        background: #15803d;
      }
      .toast-item.tone-error {
        background: #b91c1c;
      }
      .toast-item button {
        border: 0;
        background: transparent;
        color: inherit;
        font-size: 1.2rem;
        line-height: 1;
        cursor: pointer;
      }
    `,
  ],
})
export class ToastStackComponent {
  readonly toast = inject(ToastService);
}
