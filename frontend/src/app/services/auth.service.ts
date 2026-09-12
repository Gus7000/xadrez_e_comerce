import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  // Token mantido apenas em memória até a dupla decidir como será o login.
  private token: string | null = null;

  setToken(token: string): void {
    this.token = token.trim() || null;
  }

  getToken(): string | null {
    return this.token;
  }

}
