import { Injectable, computed, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_CONFIG } from '../core/keycloak.config';
import { lerJwt } from '../core/jwt';

// Autenticação do painel:
// 1) Principal: login pelo Keycloak (Authorization Code + PKCE) com o client público "frontend-app".
//    O token fica só em memória e é renovado automaticamente antes de expirar.
@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly keycloak = new Keycloak(KEYCLOAK_CONFIG);
  private readonly tokenAtual = signal<string | null>(null);

  readonly viaKeycloak = signal(false);
  readonly keycloakDisponivel = signal(false);

  // Dados do token para exibir na topbar (usuário, roles, validade)
  readonly sessao = computed(() => lerJwt(this.tokenAtual()));
  readonly isAdmin = computed(() => this.sessao()?.roles.includes('ADMIN') ?? false);

  // Chamado uma vez na inicialização (provideAppInitializer em app.config.ts).
  // Também processa o retorno do login (?code=... na URL).
  async iniciar(): Promise<void> {
    this.keycloak.onTokenExpired = () => void this.tokenValido();
    this.keycloak.onAuthRefreshSuccess = () => this.aplicarTokenKeycloak();
    this.keycloak.onAuthLogout = () => this.limpar();
    try {
      // init() sem onLoad não fala com o servidor; testamos se o Keycloak responde para não
      // mandar o usuário para uma tela de login fora do ar. "no-cors": só importa se há resposta.
      const realm = `${KEYCLOAK_CONFIG.url}/realms/${KEYCLOAK_CONFIG.realm}/.well-known/openid-configuration`;
      await fetch(realm, { mode: 'no-cors', signal: AbortSignal.timeout(3000) });
      const autenticado = await this.keycloak.init({
        pkceMethod: 'S256',
        checkLoginIframe: false,
      });
      this.keycloakDisponivel.set(true);
      if (autenticado) {
        this.aplicarTokenKeycloak();
      }
    } catch (erro) {
      // Keycloak fora do ar ou troca do code recusada (ex.: "Web origins" do client sem http://localhost:4200).
      console.warn('Login pelo Keycloak indisponível (servidor fora do ar ou client "frontend-app" mal configurado). '
        + 'Confira Web origins = http://localhost:4200.', erro);
      this.keycloakDisponivel.set(false);
    }
  }

  // Vai para a tela de login do Keycloak e volta para a rota informada.
  login(rota = '/admin'): void {
    void this.keycloak.login({ redirectUri: window.location.origin + rota });
  }

  logout(): void {
    if (this.viaKeycloak()) {
      void this.keycloak.logout({ redirectUri: window.location.origin + '/catalogo' });
      return;
    }
    this.limpar();
    window.location.reload();
  }

  // Token renovado se estiver a menos de 30s de expirar (usado pelo interceptor).
  async tokenValido(): Promise<string | null> {
    if (!this.viaKeycloak()) {
      return this.tokenAtual();
    }
    try {
      await this.keycloak.updateToken(30);
      this.aplicarTokenKeycloak();
    } catch {
      // Sessão do Keycloak acabou: volta para o login
      this.login(window.location.pathname);
    }
    return this.tokenAtual();
  }

  getToken(): string | null {
    return this.tokenAtual();
  }

  private aplicarTokenKeycloak(): void {
    this.viaKeycloak.set(true);
    this.tokenAtual.set(this.keycloak.token ?? null);
  }

  private limpar(): void {
    this.viaKeycloak.set(false);
    this.tokenAtual.set(null);
  }

}
