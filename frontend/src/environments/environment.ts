// Ambiente de desenvolvimento e testes (ng serve / ng test): backend e Keycloak locais.
// No build de produção (ng build) este arquivo é trocado por environment.prod.ts
// (fileReplacements em angular.json).
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',
  keycloakUrl: 'http://localhost:8180',
};
