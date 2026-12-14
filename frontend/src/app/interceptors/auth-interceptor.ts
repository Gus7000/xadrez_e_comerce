import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { API_URL } from '../core/api';

// Prefixos de rota protegidos da API. Compara o caminho por segmento: '/me' casa com
// '/me' e '/me/foto', mas não com '/meus-dados' (antes, um includes('/me/') deixava o
// GET /me — perfil e foto — sair sem token e voltar 401).
const PREFIXOS_COM_TOKEN = ['/admin', '/me', '/ceps'];

// Caminho-base da API: '' no dev (http://localhost:8080) e '/api' em produção (mesma origem).
const BASE_API = new URL(API_URL, 'http://localhost').pathname.replace(/\/$/, '');

export function exigeToken(url: string, base = BASE_API): boolean {
  let caminho = new URL(url, 'http://localhost').pathname;
  if (base && (caminho === base || caminho.startsWith(base + '/'))) {
    caminho = caminho.slice(base.length) || '/';
  }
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
