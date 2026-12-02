import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_V1 } from '../config/api.config';
import { ItemEnvelope, ListEnvelope } from '../models/api.model';
import { ProductReview, ReviewPayload } from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);

  async fetchProductReviews(productId: string): Promise<ProductReview[]> {
    const res = await firstValueFrom(
      this.http.get<ListEnvelope<ProductReview>>(
        `${API_V1}/products/${encodeURIComponent(productId)}/reviews?limit=50`,
      ),
    );
    return res.data ?? [];
  }

  async createReview(productId: string, payload: ReviewPayload): Promise<ProductReview> {
    const res = await firstValueFrom(
      this.http.post<ItemEnvelope<ProductReview>>(
        `${API_V1}/products/${encodeURIComponent(productId)}/reviews`,
        payload,
      ),
    );
    return res.data;
  }

  async updateReview(reviewId: string, payload: ReviewPayload): Promise<ProductReview> {
    const res = await firstValueFrom(
      this.http.put<ItemEnvelope<ProductReview>>(
        `${API_V1}/reviews/${encodeURIComponent(reviewId)}`,
        payload,
      ),
    );
    return res.data;
  }

  async deleteReview(reviewId: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API_V1}/reviews/${encodeURIComponent(reviewId)}`));
  }
}
