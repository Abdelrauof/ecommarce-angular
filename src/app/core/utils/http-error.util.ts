import { HttpErrorResponse } from '@angular/common/http';

interface RouteApiErrorBody {
  message?: string;
  errors?: { msg?: string; message?: string } | Array<{ msg?: string; message?: string }>;
}

export function extractApiError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as RouteApiErrorBody | string | null;
    if (typeof body === 'string' && body.trim()) {
      return body;
    }
    if (body && typeof body === 'object') {
      if (Array.isArray(body.errors) && body.errors.length > 0) {
        const first = body.errors[0];
        if (first?.msg) return first.msg;
        if (first?.message) return first.message;
      } else if (body.errors && !Array.isArray(body.errors)) {
        if (body.errors.msg) return body.errors.msg;
        if (body.errors.message) return body.errors.message;
      }
      if (body.message) {
        return body.message;
      }
    }
    if (err.status === 0) {
      return 'Unable to reach the server. Check your internet connection.';
    }
    if (err.status === 401) {
      return 'Your session has expired. Please sign in again.';
    }
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
