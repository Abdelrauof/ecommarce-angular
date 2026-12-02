import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1 } from '../config/api.config';
import { ItemEnvelope, ListEnvelope } from '../models/api.model';
import { CreateAddressPayload, SavedAddress } from '../models/address.model';

@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly http = inject(HttpClient);
  readonly addresses = signal<SavedAddress[]>([]);

  async fetchAddresses(): Promise<SavedAddress[]> {
    const res = await firstValueFrom(
      this.http.get<ListEnvelope<SavedAddress>>(`${API_V1}/addresses`),
    );
    this.addresses.set(res.data ?? []);
    return this.addresses();
  }

  async fetchAddressById(id: string): Promise<SavedAddress> {
    const res = await firstValueFrom(
      this.http.get<ItemEnvelope<SavedAddress>>(`${API_V1}/addresses/${encodeURIComponent(id)}`),
    );
    return res.data;
  }

  async addAddress(payload: CreateAddressPayload): Promise<SavedAddress[]> {
    const res = await firstValueFrom(
      this.http.post<ListEnvelope<SavedAddress>>(`${API_V1}/addresses`, payload),
    );
    this.addresses.set(res.data ?? []);
    return this.addresses();
  }

  async removeAddress(id: string): Promise<SavedAddress[]> {
    const res = await firstValueFrom(
      this.http.delete<ListEnvelope<SavedAddress>>(`${API_V1}/addresses/${encodeURIComponent(id)}`),
    );
    this.addresses.set(res.data ?? []);
    return this.addresses();
  }

  clear(): void {
    this.addresses.set([]);
  }
}
