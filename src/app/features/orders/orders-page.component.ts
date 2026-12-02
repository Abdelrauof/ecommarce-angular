import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { extractApiError } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css',
})
export class OrdersPageComponent implements OnInit {
  readonly orderService = inject(OrderService);
  readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');

  ngOnInit(): void {
    void this.loadOrders();
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      await this.orderService.fetchUserOrders();
      if (this.auth.isLoggedIn()) {
        // Refresh cart in case Stripe online payment just completed and cleared the server cart.
        await this.cart.fetchCart().catch(() => []);
      }
    } catch (err) {
      this.errorMsg.set(extractApiError(err, 'Could not load your orders.'));
    } finally {
      this.loading.set(false);
    }
  }
}
