import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { mensagemErro } from '../../core/http-erro';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { MeService } from '../../services/me.service';
import { problemaImagem } from '../../shared/recorte/recorte-imagem';
import { RecorteImagemService } from '../../shared/recorte/recorte-imagem.service';

@Component({
  selector: 'app-foto-perfil',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, ImagemUrlPipe],
  template: `
    <section class="foto" aria-labelledby="titulo-foto">
      <h3 id="titulo-foto" class="gb-caps">Foto de perfil</h3>
      <div class="linha">
        <div class="avatar">
          @if (me.fotoUrl() | imagemUrl; as url) {
            <img [src]="url" alt="Foto de perfil">
          } @else {
            <mat-icon aria-hidden="true">person</mat-icon>
          }
        </div>
        <div class="acoes">
          <input #arquivo type="file" hidden accept="image/jpeg,image/png,image/webp" (change)="selecionar($event)">
          <button mat-stroked-button type="button" [disabled]="salvando()" (click)="arquivo.click()">
            <mat-icon>upload</mat-icon> {{ salvando() ? 'Enviando...' : 'Trocar foto' }}
          </button>
          @if (me.fotoUrl()) {
            <button mat-button type="button" [disabled]="salvando()" (click)="remover()">
              <mat-icon>delete</mat-icon> Remover
            </button>
          }
          <span class="gb-muted">JPG, PNG ou WebP · até 20 MB</span>
        </div>
      </div>
      @if (salvando()) { <mat-progress-bar mode="indeterminate" aria-label="Enviando foto" /> }
    </section>
  `,
  styles: `
    .foto { margin-top: 8px; }
    .linha { display: flex; align-items: center; gap: 16px; }
    .avatar { width: 72px; height: 72px; display: grid; place-items: center; overflow: hidden; border-radius: 50%; background: var(--gb-surface-high); color: var(--gb-muted); }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .acoes { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .acoes .gb-muted { flex-basis: 100%; font-size: .75rem; }
  `,
})
export class FotoPerfil {
  protected readonly me = inject(MeService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly recorte = inject(RecorteImagemService);
  readonly salvando = signal(false);

  selecionar(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    const problema = problemaImagem(arquivo);
    if (problema === 'tipo') {
      this.aviso('Formato não aceito. Use JPG, PNG ou WebP.');
      return;
    }
    if (problema === 'tamanho') {
      this.aviso('Arquivo original muito grande. Selecione uma imagem de até 20 MB.');
      return;
    }
    // recorte 1:1 antes de enviar; Cancelar não envia nada
    this.recorte.abrir(arquivo, 'perfil').subscribe((resultado) => {
      if (resultado) this.enviar(resultado.arquivo);
    });
  }

  private enviar(arquivo: File): void {
    this.salvando.set(true);
    this.me.enviarFoto(arquivo).subscribe({
      next: () => {
        this.salvando.set(false);
        this.aviso('Foto de perfil atualizada.');
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        this.aviso(e.status === 413 ? 'Arquivo muito grande.' : mensagemErro(e, 'Não foi possível atualizar a foto.'));
      },
    });
  }

  remover(): void {
    this.salvando.set(true);
    this.me.removerFoto().subscribe({
      next: () => {
        this.salvando.set(false);
        this.aviso('Foto de perfil removida.');
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        this.aviso(mensagemErro(e, 'Não foi possível remover a foto.'));
      },
    });
  }

  private aviso(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', { duration: 4000, verticalPosition: 'top' });
  }
}
