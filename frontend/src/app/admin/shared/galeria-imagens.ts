import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, concatMap, from, of, map, finalize, toArray } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { Imagem } from '../../models/admin.model';
import { DonoImagem, ImagemService } from '../../services/imagem.service';
import { problemaImagem } from '../../shared/recorte/recorte-imagem';
import { RecorteImagemService } from '../../shared/recorte/recorte-imagem.service';

const LIMITE_IMAGENS = 5;
const TEMPO_MINIMO_PREVIEW_MS = 100;

@Component({
  selector: 'app-galeria-imagens',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressBarModule, MatProgressSpinnerModule, ImagemUrlPipe],
  template: `
    <section class="galeria" aria-labelledby="titulo-galeria">
      <div class="cabecalho">
        <div>
          <h2 id="titulo-galeria" class="gb-card-title">{{ titulo() }}</h2>
          <p class="gb-muted">JPG, PNG ou WebP · até 20 MB por imagem</p>
        </div>
        <span class="gb-chip gb-chip-neutral">{{ imagensVisiveis().length + pendentes().length }}/5 imagens</span>
      </div>

      <div class="dropzone" [class.arrastando]="arrastando()" [class.bloqueado]="enviando()"
           (dragover)="arrastar($event)" (dragleave)="sairDaArea($event)" (drop)="soltar($event)">
        <mat-icon aria-hidden="true">cloud_upload</mat-icon>
        <strong>{{ enviando() ? 'Enviando e otimizando imagem...' : 'Arraste imagens aqui' }}</strong>
        <span class="gb-muted">ou selecione arquivos no seu dispositivo</span>
        <button mat-stroked-button type="button" [disabled]="enviando() || recortando()" (click)="arquivoInput.click()">
          <mat-icon>folder_open</mat-icon> Selecionar imagens
        </button>
        <input #arquivoInput type="file" hidden accept="image/jpeg,image/png,image/webp"
               multiple (change)="selecionar($event)">
      </div>
      @if (enviando()) { <mat-progress-bar mode="indeterminate" aria-label="Enviando imagem" /> }
      @if (erroStatus() !== null) {
        <p class="erro" role="alert">Não foi possível carregar as imagens. Tente novamente.</p>
      }
      @if (imagensVisiveis().length || pendentes().length) {
        <div class="itens" aria-label="Imagens cadastradas">
          @for (imagem of imagensVisiveis(); track imagem.id) {
            <article class="item">
              <div class="miniatura">
                @if (imagem.url | imagemUrl; as url) {
                  <img [src]="url" alt="Imagem cadastrada" loading="lazy">
                }
                @if (principalPendente() === 'existente:' + imagem.id) { <span class="principal">Principal</span> }
              </div>
              <span class="tamanho gb-muted">{{ tamanho(imagem.tamanho) }}</span>
              <div class="acoes">
                @if (principalPendente() !== 'existente:' + imagem.id) {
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
          @for (pendente of pendentes(); track pendente.chave) {
            <article class="item">
              <div class="miniatura">
                @if (pendente.carregando) {
                  <div class="preparando" role="status" aria-live="polite">
                    <mat-spinner diameter="28" aria-label="Preparando prévia"></mat-spinner>
                    <span>Preparando prévia...</span>
                  </div>
                }
                <img [src]="pendente.preview" alt="Prévia da imagem selecionada"
                     [class.oculta]="pendente.carregando" (load)="pendenteCarregado(pendente.chave)"
                     (error)="pendenteComErro(pendente.chave)">
                @if (principalPendente() === pendente.chave) { <span class="principal">Principal</span> }
              </div>
              <span class="tamanho gb-muted">{{ tamanho(pendente.arquivo.size) }} · pendente</span>
              <div class="acoes">
                @if (principalPendente() !== pendente.chave) {
                  <button mat-icon-button type="button" aria-label="Definir como principal"
                          [disabled]="enviando()" (click)="definirPrincipalPendente(pendente.chave)">
                    <mat-icon>star_border</mat-icon>
                  </button>
                } @else {
                  <mat-icon class="estrela" aria-label="Imagem principal">star</mat-icon>
                }
                <button mat-icon-button class="gb-btn-danger" type="button" aria-label="Remover seleção"
                        [disabled]="enviando()" (click)="removerPendente(pendente.chave)">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </article>
          }
        </div>
      } @else if (!enviando() && erroStatus() === null && !pendentes().length) {
        <p class="vazio gb-muted">Nenhuma imagem cadastrada. A primeira enviada será a principal.</p>
      }
    </section>
  `,
  styles: `
    .galeria { display: block; margin-top: 24px; }
    .cabecalho { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
    .gb-card-title { margin-bottom: 2px; }
    .cabecalho p { margin: 0; font-size: .8125rem; }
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
    .miniatura img.oculta { visibility: hidden; }
    .preparando { position: absolute; inset: 0; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: var(--gb-ink-2); background: var(--gb-surface-high); font-size: .75rem; }
    .preparando mat-spinner { --mdc-circular-progress-active-indicator-color: var(--gb-brass); }
    .principal { position: absolute; left: 6px; top: 6px; padding: 3px 6px; color: var(--gb-brass); background: var(--gb-surface); border: 1px solid var(--gb-brass-soft); font-size: .6875rem; font-weight: 600; }
    .tamanho { display: block; padding: 8px 8px 0; font-size: .75rem; }
    .acoes { display: flex; align-items: center; justify-content: flex-end; gap: 2px; padding: 2px 4px 4px; }
    .acoes .estrela { color: var(--gb-brass); margin: 0 8px; }
    @media (max-width: 600px) { .itens { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `,
})
export class GaleriaImagens implements OnInit, OnDestroy {
  readonly dono = input.required<DonoImagem>();
  readonly donoId = input<number | null>(null);
  readonly titulo = input('Imagens');

  private readonly service = inject(ImagemService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly recorte = inject(RecorteImagemService);

  readonly imagens = signal<Imagem[]>([]);
  readonly enviando = signal(false);
  /** Diálogos de recorte abertos (um por arquivo escolhido). */
  readonly recortando = signal(false);
  readonly arrastando = signal(false);
  readonly erroStatus = signal<number | null>(null);
  readonly pendentes = signal<{ arquivo: File; preview: string; chave: string; carregando: boolean }[]>([]);
  readonly excluidas = signal<Set<number>>(new Set());
  readonly principalPendente = signal<string | null>(null);
  private contadorPreview = 0;
  private temporizadoresPreview = new Map<string, ReturnType<typeof setTimeout>>();

  ngOnInit(): void {
    const id = this.donoId();
    if (id) this.carregar();
  }

  ngOnDestroy(): void {
    for (const temporizador of this.temporizadoresPreview.values()) clearTimeout(temporizador);
    this.temporizadoresPreview.clear();
  }

  carregar(): void {
    const id = this.donoId();
    if (!id) return;
    this.service.listar(this.dono(), id).subscribe({
      next: (imagens) => {
        this.imagens.set(imagens);
        this.erroStatus.set(null);
        const principal = imagens.find((imagem) => imagem.principal) ?? imagens[0] ?? null;
        if (principal) this.principalPendente.set(`existente:${principal.id}`);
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
    if (!this.enviando() && !this.recortando()) void this.escolherArquivos(Array.from(event.dataTransfer?.files ?? []));
  }

  selecionar(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivos = Array.from(input.files ?? []);
    input.value = '';
    void this.escolherArquivos(arquivos);
  }

  definirPrincipal(imagem: Imagem): void {
    this.principalPendente.set(`existente:${imagem.id}`);
  }

  definirPrincipalPendente(chave: string): void {
    this.principalPendente.set(chave);
  }

  excluir(imagem: Imagem): void {
    this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data: { titulo: 'Excluir imagem', mensagem: 'Excluir esta imagem do produto?', confirmar: 'Excluir' },
    }).afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.excluidas.update((atuais) => new Set([...atuais, imagem.id]));
      if (this.principalPendente() === `existente:${imagem.id}`) this.principalPendente.set(null);
    });
  }

  imagensVisiveis(): Imagem[] {
    return this.imagens().filter((imagem) => !this.excluidas().has(imagem.id));
  }

  removerPendente(chave: string): void {
    const pendente = this.pendentes().find((item) => item.chave === chave);
    if (pendente && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(pendente.preview);
    this.cancelarTemporizadorPreview(chave);
    this.pendentes.update((atuais) => atuais.filter((item) => item.chave !== chave));
    if (this.principalPendente() === chave) this.principalPendente.set(null);
  }

  pendenteCarregado(chave: string): void {
    if (this.temporizadoresPreview.has(chave)) return;
    const temporizador = setTimeout(() => {
      this.pendentes.update((atuais) =>
        atuais.map((item) => item.chave === chave ? { ...item, carregando: false } : item)
      );
      this.temporizadoresPreview.delete(chave);
    }, TEMPO_MINIMO_PREVIEW_MS);
    this.temporizadoresPreview.set(chave, temporizador);
  }

  pendenteComErro(chave: string): void {
    this.cancelarTemporizadorPreview(chave);
    this.pendentes.update((atuais) =>
      atuais.map((item) => item.chave === chave ? { ...item, carregando: false } : item)
    );
  }

  /**
   * Arquivos escolhidos ou soltos: valida tipo/tamanho e o limite ANTES de abrir o recorte, abre o
   * diálogo um por vez e só então entram nos pendentes (prévia e envio continuam como antes).
   */
  async escolherArquivos(arquivos: File[]): Promise<void> {
    const validos = arquivos.filter((arquivo) => this.validar(arquivo));
    if (!validos.length) return;
    const vagas = Math.max(0, LIMITE_IMAGENS - this.imagensVisiveis().length - this.pendentes().length);
    if (validos.length > vagas) this.aviso('O máximo é de 5 imagens por dono.');
    const fila = validos.slice(0, vagas);
    if (!fila.length) return;
    this.recortando.set(true);
    try {
      const { arquivos: recortados, falhas } = await this.recorte.recortarFila(fila);
      if (falhas) this.aviso(falhas === 1 ? 'Não foi possível preparar 1 imagem.' : `Não foi possível preparar ${falhas} imagens.`);
      if (recortados.length) this.adicionarPendentes(recortados);
    } finally {
      this.recortando.set(false);
    }
  }

  adicionarPendentes(arquivos: File[]): void {
    const validos = arquivos.filter((arquivo) => this.validar(arquivo));
    if (!validos.length) return;
    const limiteDisponivel = Math.max(0, LIMITE_IMAGENS - this.imagensVisiveis().length);
    const aceitos = validos.slice(0, Math.max(0, limiteDisponivel - this.pendentes().length));
    if (!aceitos.length) {
      this.aviso('O máximo é de 5 imagens por dono.');
      return;
    }
    if (aceitos.length < validos.length) this.aviso('O máximo é de 5 imagens por dono.');
    const novos = aceitos.map((arquivo) => ({
      arquivo,
      preview: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(arquivo) : '',
      chave: `novo:${++this.contadorPreview}`,
      carregando: true,
    }));
    this.pendentes.update((atuais) => [...atuais, ...novos]);
    if (!this.principalPendente() && this.pendentes().length) {
      this.principalPendente.set(this.pendentes()[0].chave);
    }
  }

  commit(donoId: number): Observable<void> {
    this.enviando.set(true);
    const chavePrincipal = this.principalPendente();
    let principalImagemId: number | null = chavePrincipal?.startsWith('existente:')
      ? Number(chavePrincipal.slice('existente:'.length))
      : null;
    const excluidas = [...this.excluidas()];
    const pendentes = [...this.pendentes()];

    const excluir$ = (excluidas.length
      ? from(excluidas).pipe(concatMap((imagemId) => this.service.excluir(this.dono(), donoId, imagemId)))
      : of(undefined)).pipe(toArray());
    const enviar$ = from(pendentes).pipe(
      concatMap((pendente) =>
        this.service.enviar(this.dono(), donoId, pendente.arquivo).pipe(
          map((imagem) => {
            if (chavePrincipal === pendente.chave) principalImagemId = imagem.id;
            if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(pendente.preview);
            this.cancelarTemporizadorPreview(pendente.chave);
            this.pendentes.update((atuais) => atuais.filter((item) => item.chave !== pendente.chave));
            if (pendente.chave === chavePrincipal) this.principalPendente.set(`existente:${imagem.id}`);
            return imagem;
          })
        )
      ),
      toArray()
    );
    const principal$ = () => principalImagemId
      ? this.service.definirPrincipal(this.dono(), donoId, principalImagemId)
      : of(null);

    return excluir$.pipe(
      concatMap(() => enviar$),
      concatMap(() => principal$()),
      map(() => {
        this.excluidas.set(new Set());
        this.carregar();
        return;
      }),
      finalize(() => this.enviando.set(false))
    );
  }

  tamanho(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private validar(arquivo: File): boolean {
    const problema = problemaImagem(arquivo);
    if (problema === 'tipo') {
      this.aviso('Formato não aceito. Use JPG, PNG ou WebP.');
      return false;
    }
    if (problema === 'tamanho') {
      this.aviso('Arquivo original muito grande. Selecione uma imagem de até 20 MB.');
      return false;
    }
    return true;
  }

  private cancelarTemporizadorPreview(chave: string): void {
    const temporizador = this.temporizadoresPreview.get(chave);
    if (temporizador) clearTimeout(temporizador);
    this.temporizadoresPreview.delete(chave);
  }

  private aviso(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', { duration: 4000, verticalPosition: 'top' });
  }
}
