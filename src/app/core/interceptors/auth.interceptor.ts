import { HttpInterceptorFn } from '@angular/common/http';
import { STORE_KEYS } from '../config/api.config';

export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('https://ecommerce.routemisr.com')) {
    return next(req);
  }

  const token = localStorage.getItem(STORE_KEYS.token);
  if (!token) {
    return next(req);
  }

  const cloned = req.clone({
    setHeaders: { token },
  });
  return next(cloned);
};
