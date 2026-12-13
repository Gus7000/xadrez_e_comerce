import { ApplicationConfig, DEFAULT_CURRENCY_CODE, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Router, ViewTransitionInfo, provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';
import { PaginatorPt } from './core/paginator-pt';
import { movimentoReduzido } from './core/acessibilidade/acessibilidade.service';
import { AuthService } from './services/auth.service';

// Moeda (R$ 1.234,56) e datas no padrão brasileiro em todos os pipes
registerLocaleData(localePt, 'pt-BR');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Inicializa o Keycloak (e processa o retorno do login) antes da primeira navegação
    provideAppInitializer(() => inject(AuthService).iniciar()),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Transição de página da loja (DESIGN.md 9.2). Navegador sem a API: troca normal.
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: pularTransicaoForaDaLoja }),
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'BRL' },
    { provide: MatPaginatorIntl, useClass: PaginatorPt },
  ]
};

/**
 * Só a loja tem transição de página: pula no admin (que fica como era), com movimento
 * reduzido e quando só a query string muda (filtros do catálogo).
 */
export function pularTransicaoForaDaLoja({ transition }: ViewTransitionInfo): void {
  const navegacao = inject(Router).currentNavigation();
  const caminho = (url: string | undefined) => (url ?? '').split(/[?#]/)[0];
  const destino = caminho(navegacao?.finalUrl?.toString());
  const origem = caminho(navegacao?.previousNavigation?.finalUrl?.toString());
  const reduzir = movimentoReduzido();
  if (reduzir || destino === origem || destino.startsWith('/admin') || origem.startsWith('/admin')) {
    transition.skipTransition();
  }
}
