import { CatalogProduct } from './catalog.model';

export interface ShippingDetails {
  details: string;
  phone: string;
  city: string;
  postalCode?: string;
}

export interface OrderEntry {
  _id?: string;
  product: CatalogProduct;
  count: number;
  price?: number;
}

export interface CustomerOrder {
  _id: string;
  id?: number;
  createdAt: string;
  isDelivered?: boolean;
  isPaid?: boolean;
  paidAt?: string;
  paymentMethodType?: 'cash' | 'card' | string;
  taxPrice?: number;
  shippingPrice?: number;
  totalOrderPrice?: number;
  shippingAddress?: ShippingDetails;
  cartItems?: OrderEntry[];
  user?: {
    _id?: string;
    name?: string;
    email?: string;
    phone?: string;
  };
}

export type PaymentKind = 'cash' | 'online';

export interface CheckoutSessionResult {
  status: string;
  session?: {
    url: string;
  };
}
