import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  const endpointRequiresToken = ['/admin/', '/me/', '/ceps/', '/cliente/'].some(
    endpoint => req.url.includes(endpoint)
  );

  if (!endpointRequiresToken) {
    return next(req);
  }

  // Garante um token válido (renova pelo Keycloak se estiver perto de expirar) antes de enviar
  return from(auth.tokenValido()).pipe(
    switchMap((token) =>
      next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req)
    )
  );
};
