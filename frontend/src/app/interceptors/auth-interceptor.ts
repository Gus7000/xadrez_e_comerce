import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Prefixos de rota protegidos da API. Compara o caminho por segmento: '/me' casa com
// '/me' e '/me/foto', mas não com '/meus-dados' (antes, um includes('/me/') deixava o
// GET /me — perfil e foto — sair sem token e voltar 401).
const PREFIXOS_COM_TOKEN = ['/admin', '/me', '/ceps'];

export function exigeToken(url: string): boolean {
  const caminho = new URL(url, 'http://localhost').pathname;
  return PREFIXOS_COM_TOKEN.some((prefixo) => caminho === prefixo || caminho.startsWith(prefixo + '/'));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!exigeToken(req.url)) {
    return next(req);
  }
  const auth = inject(AuthService);

  // Garante um token válido (renova pelo Keycloak se estiver perto de expirar) antes de enviar
  return from(auth.tokenValido()).pipe(
    switchMap((token) =>
      next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req)
    )
  );
};
