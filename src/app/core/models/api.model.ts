export interface PaginationMeta {
  currentPage?: number;
  numberOfPages?: number;
  limit?: number;
  nextPage?: number;
  prevPage?: number;
}

export interface ListEnvelope<T> {
  results?: number;
  metadata?: PaginationMeta;
  data: T[];
}

export interface ItemEnvelope<T> {
  data: T;
}

export interface StatusResponse {
  status?: string;
  statusMsg?: string;
  message?: string;
}
