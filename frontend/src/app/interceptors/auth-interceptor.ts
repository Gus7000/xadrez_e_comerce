import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).getToken();

  const endpointRequiresToken = ['/admin/', '/me/', '/ceps/', '/cliente/'].some(
    endpoint => req.url.includes(endpoint)
  );

  if (token && endpointRequiresToken) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(req);
};
