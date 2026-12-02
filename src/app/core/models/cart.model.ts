import { CatalogProduct } from './catalog.model';

export interface CartEntry {
  _id?: string;
  product: CatalogProduct;
  count: number;
  price: number;
}

export interface CartSnapshot {
  _id?: string;
  cartOwner?: string;
  products: CartEntry[];
  totalCartPrice: number;
  totalAfterDiscount?: number;
}

export interface CartEnvelope {
  status: string;
  numOfCartItems: number;
  cartId?: string;
  data: CartSnapshot;
}
