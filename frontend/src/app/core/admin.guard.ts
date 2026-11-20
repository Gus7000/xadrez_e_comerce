import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Sem sessão, manda para o login e volta pela tela que decide o tipo de acesso.
export const adminGuard: CanActivateFn = (_route, _state) => {
  const auth = inject(AuthService);
  if (auth.getToken()) {
    return true;
  }
  if (auth.keycloakDisponivel()) {
    auth.login('/acesso');
  }
  return false;
};
