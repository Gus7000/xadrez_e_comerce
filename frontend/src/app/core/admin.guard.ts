import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Sem sessão, manda para a tela de login do Keycloak e volta para a rota pedida.
// Se o Keycloak estiver fora do ar, deixa entrar: as telas mostram "Sessão necessária" (token manual).
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.getToken() || !auth.keycloakDisponivel()) {
    return true;
  }
  auth.login(state.url);
  return false;
};
