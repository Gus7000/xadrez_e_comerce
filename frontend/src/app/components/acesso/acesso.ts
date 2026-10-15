import { Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-acesso',
  imports: [MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './acesso.html',
  styleUrl: './acesso.css',
})
export class Acesso implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    if (this.auth.getToken() && !this.auth.isAdmin()) {
      void this.router.navigateByUrl('/enderecos', { replaceUrl: true });
    }
  }

  entrar(): void {
    this.auth.login('/acesso');
  }
}