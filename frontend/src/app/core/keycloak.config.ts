// Client PÚBLICO do Angular no Keycloak (sem secret). Criado no realm xadrez-e-comerce com:
// Standard flow ligado, Client authentication desligado, PKCE S256,
// redirect http://localhost:4200/* e web origin http://localhost:4200.
export const KEYCLOAK_CONFIG = {
  url: 'http://localhost:8180',
  realm: 'xadrez-e-comerce',
  clientId: 'frontend-app',
};
