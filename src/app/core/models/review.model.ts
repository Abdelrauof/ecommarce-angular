export interface ReviewAuthor {
  _id: string;
  name: string;
}

export interface ProductReview {
  _id: string;
  review: string;
  rating: number;
  product: string;
  user?: ReviewAuthor;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewPayload {
  review: string;
  rating: number;
}
