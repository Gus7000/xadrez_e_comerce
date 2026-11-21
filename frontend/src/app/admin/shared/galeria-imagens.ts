import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY, concatMap, from, finalize, catchError } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { Imagem } from '../../models/admin.model';
import { DonoImagem, ImagemService } from '../../services/imagem.service';

const TIPOS_ACEITOS = new Set(['image/jpeg', 'image/png', 'image/webp']);
const LIMITE_BYTES = 20 * 1024 * 1024;

@Component({
  selector: 'app-galeria-imagens',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressBarModule, ImagemUrlPipe],
  template: `
    <section class="galeria" aria-labelledby="titulo-galeria">
      <div class="cabecalho">
        <div>
          <h2 id="titulo-galeria" class="gb-card-title">{{ titulo() }}</h2>
          <p class="gb-muted">JPG, PNG ou WebP · até 20 MB por imagem</p>
        </div>
        <span class="gb-chip gb-chip-neutral">{{ imagens().length }}/5 imagens</span>
      </div>

      <div class="dropzone" [class.arrastando]="arrastando()" [class.bloqueado]="enviando()"
           (dragover)="arrastar($event)" (dragleave)="sairDaArea($event)" (drop)="soltar($event)">
        <mat-icon aria-hidden="true">cloud_upload</mat-icon>
        <strong>{{ enviando() ? 'Enviando e otimizando imagem...' : 'Arraste imagens aqui' }}</strong>
        <span class="gb-muted">ou selecione arquivos no seu dispositivo</span>
        <button mat-stroked-button type="button" [disabled]="enviando()" (click)="arquivoInput.click()">
          <mat-icon>folder_open</mat-icon> Selecionar imagens
        </button>
        <input #arquivoInput type="file" hidden accept="image/jpeg,image/png,image/webp"
               multiple (change)="selecionar($event)">
      </div>
      @if (enviando()) { <mat-progress-bar mode="indeterminate" aria-label="Enviando imagem" /> }
      @if (erroStatus() !== null) {
        <p class="erro" role="alert">Não foi possível carregar as imagens. Tente novamente.</p>
      }
      @if (imagens().length) {
        <div class="itens" aria-label="Imagens cadastradas">
          @for (imagem of imagens(); track imagem.id) {
            <article class="item">
              <div class="miniatura">
                @if (imagem.url | imagemUrl; as url) {
                  <img [src]="url" alt="Imagem cadastrada" loading="lazy">
                }
                @if (imagem.principal) { <span class="principal">Principal</span> }
              </div>
              <span class="tamanho gb-muted">{{ tamanho(imagem.tamanho) }}</span>
              <div class="acoes">
                @if (!imagem.principal) {
                  <button mat-icon-button type="button" aria-label="Definir como principal"
                          [disabled]="enviando()" (click)="definirPrincipal(imagem)">
                    <mat-icon>star_border</mat-icon>
                  </button>
                } @else {
                  <mat-icon class="estrela" aria-label="Imagem principal">star</mat-icon>
                }
                <a mat-icon-button [href]="(imagem.url + '?download=true') | imagemUrl"
                   target="_blank" rel="noopener" aria-label="Baixar imagem">
                  <mat-icon>download</mat-icon>
                </a>
                <button mat-icon-button class="gb-btn-danger" type="button" aria-label="Excluir imagem"
                        [disabled]="enviando()" (click)="excluir(imagem)">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </article>
          }
        </div>
      } @else if (!enviando() && erroStatus() === null) {
        <p class="vazio gb-muted">Nenhuma imagem cadastrada. A primeira enviada será a principal.</p>
      }
    </section>
  `,
  styles: `
    .galeria { display: block; margin-top: 24px; }
    .cabecalho { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
    .gb-card-title { margin-bottom: 2px; }
    .cabecalho p { margin: 0; font-size: 13px; }
    .dropzone { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 28px 16px; border: 1px dashed var(--gb-line); border-radius: 4px; background: var(--gb-surface-low); text-align: center; transition: background .15s, border-color .15s; }
    .dropzone.arrastando { border-color: var(--gb-brass); background: color-mix(in srgb, var(--gb-brass) 8%, white); }
    .dropzone.bloqueado { opacity: .7; }
    .dropzone > mat-icon { color: var(--gb-brass); font-size: 32px; width: 32px; height: 32px; }
    .dropzone button { margin-top: 4px; }
    .erro { color: var(--gb-danger); margin: 12px 0 0; }
    .vazio { padding: 20px 0 4px; text-align: center; }
    .itens { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; margin-top: 16px; }
    .item { min-width: 0; border: 1px solid var(--gb-line); border-radius: 4px; overflow: hidden; background: var(--gb-surface); }
    .miniatura { position: relative; aspect-ratio: 1; background: var(--gb-surface-high); }
    .miniatura img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .principal { position: absolute; left: 6px; top: 6px; padding: 3px 6px; color: var(--gb-brass); background: var(--gb-surface); border: 1px solid var(--gb-brass-soft); font-size: 11px; font-weight: 600; }
    .tamanho { display: block; padding: 8px 8px 0; font-size: 12px; }
    .acoes { display: flex; align-items: center; justify-content: flex-end; gap: 2px; padding: 2px 4px 4px; }
    .acoes .estrela { color: var(--gb-brass); margin: 0 8px; }
    @media (max-width: 600px) { .itens { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `,
})
export class GaleriaImagens implements OnInit {
  readonly dono = input.required<DonoImagem>();
  readonly donoId = input.required<number>();
  readonly titulo = input('Imagens');

  private readonly service = inject(ImagemService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly imagens = signal<Imagem[]>([]);
  readonly enviando = signal(false);
  readonly arrastando = signal(false);
  readonly erroStatus = signal<number | null>(null);

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.service.listar(this.dono(), this.donoId()).subscribe({
      next: (imagens) => {
        this.imagens.set(imagens);
        this.erroStatus.set(null);
      },
      error: (e: HttpErrorResponse) => this.erroStatus.set(e.status),
    });
  }

  arrastar(event: DragEvent): void {
    event.preventDefault();
    if (!this.enviando()) this.arrastando.set(true);
  }

  sairDaArea(event: DragEvent): void {
    event.preventDefault();
    this.arrastando.set(false);
  }

  soltar(event: DragEvent): void {
    event.preventDefault();
    this.arrastando.set(false);
    if (!this.enviando()) this.enviar(Array.from(event.dataTransfer?.files ?? []));
  }

  selecionar(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.enviar(Array.from(input.files ?? []));
    input.value = '';
  }

  definirPrincipal(imagem: Imagem): void {
    this.enviando.set(true);
    this.service.definirPrincipal(this.dono(), this.donoId(), imagem.id).subscribe({
      next: () => {
        this.aviso('Imagem principal definida.');
        this.carregar();
        this.enviando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.aviso(mensagemErro(e, 'Não foi possível definir a imagem principal.'));
      },
    });
  }

  excluir(imagem: Imagem): void {
    this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data: { titulo: 'Excluir imagem', mensagem: 'Excluir esta imagem do produto?', confirmar: 'Excluir' },
    }).afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.enviando.set(true);
      this.service.excluir(this.dono(), this.donoId(), imagem.id).subscribe({
        next: () => {
          this.aviso('Imagem excluída.');
          this.carregar();
          this.enviando.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.enviando.set(false);
          this.aviso(mensagemErro(e, 'Não foi possível excluir a imagem.'));
        },
      });
    });
  }

  tamanho(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private enviar(arquivos: File[]): void {
    const validos = arquivos.filter((arquivo) => this.validar(arquivo));
    if (!validos.length) return;
    this.enviando.set(true);
    from(validos).pipe(
      concatMap((arquivo) => this.service.enviar(this.dono(), this.donoId(), arquivo).pipe(
        catchError((e: HttpErrorResponse) => {
          this.aviso(e.status === 413 ? 'Arquivo muito grande.' : mensagemErro(e, 'Não foi possível enviar a imagem.'));
          return EMPTY;
        })
      )),
      finalize(() => {
        this.enviando.set(false);
        this.carregar();
      }),
    ).subscribe({ error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Não foi possível enviar as imagens.')) });
  }

  private validar(arquivo: File): boolean {
    if (!TIPOS_ACEITOS.has(arquivo.type)) {
      this.aviso('Formato não aceito. Use JPG, PNG ou WebP.');
      return false;
    }
    if (arquivo.size > LIMITE_BYTES) {
      this.aviso('Arquivo original muito grande. Selecione uma imagem de até 20 MB.');
      return false;
    }
    return true;
  }

  private aviso(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', { duration: 4000, verticalPosition: 'top' });
  }
}
