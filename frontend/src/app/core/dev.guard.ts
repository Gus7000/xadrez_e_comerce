import { isDevMode } from '@angular/core';
import { CanMatchFn } from '@angular/router';

/** Rotas só de desenvolvimento (ex.: /estilo). No build de produção a rota não casa e cai no '**'. */
export const devGuard: CanMatchFn = () => isDevMode();
