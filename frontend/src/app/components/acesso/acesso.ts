import { Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Logo } from '../../shared/logo/logo';

@Component({
  selector: 'app-acesso',
  imports: [Logo, MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './acesso.html',
  styleUrl: './acesso.css',
})
export class Acesso implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    if (this.auth.getToken() && !this.auth.isAdmin()) {
      void this.router.navigateByUrl('/conta', { replaceUrl: true });
    }
  }

  entrar(): void {
    this.auth.login('/acesso');
  }
}