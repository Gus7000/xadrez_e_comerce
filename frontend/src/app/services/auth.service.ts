import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private token: string | null = sessionStorage.getItem('access_token');

  setToken(token: string): void {
    this.token = token.trim() || null;
    if (this.token) {
      sessionStorage.setItem('access_token', this.token);
    } else {
      sessionStorage.removeItem('access_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

}
