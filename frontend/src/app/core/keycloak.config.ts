import { environment } from '../../environments/environment';

// Client PÚBLICO do Angular no Keycloak (sem secret), com Standard flow e PKCE S256.
// Dev: http://localhost:8180 (redirect http://localhost:4200/*). Produção: /auth na mesma
// origem; o keycloak-js recebe a URL absoluta montada a partir do endereço atual.
export const KEYCLOAK_CONFIG = {
  url: new URL(environment.keycloakUrl, globalThis.location?.origin ?? 'http://localhost').href.replace(/\/$/, ''),
  realm: 'xadrez-e-comerce',
  clientId: 'frontend-app',
};
