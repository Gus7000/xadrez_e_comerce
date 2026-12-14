// Build de produção (deploy/): SPA, API e Keycloak na mesma origem, atrás do Nginx.
// Caminhos relativos: funciona em qualquer hostname (localhost, ts.net, ...).
export const environment = {
  production: true,
  apiUrl: '/api',
  keycloakUrl: '/auth',
};
