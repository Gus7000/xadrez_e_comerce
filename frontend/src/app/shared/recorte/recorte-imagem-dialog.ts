import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSliderModule } from '@angular/material/slider';
import { CropperPosition, ImageCroppedEvent, ImageCropperComponent, ImageTransform } from 'ngx-image-cropper';
import { Botao } from '../ui/botao';
import {
  AcaoSelecao, ContextoRecorte, LADO_MAXIMO, PROPORCOES, Proporcao, QUALIDADE, ajustarSelecao, arquivoFinal,
} from './recorte-imagem';

export interface RecorteDialogData {
  arquivo: File;
  contexto: ContextoRecorte;
  /** 'loja': botões gbBotao (DESIGN.md, seção 5); 'admin' (padrão): botões do Material. */
  tema?: 'admin' | 'loja';
  /** Galeria com vários arquivos: posição na fila (1..total) e total. */
  posicao?: number;
  total?: number;
}

type AcaoImagem = 'girar' | 'espelhar' | 'restaurar';
interface BotaoAcao<T> { acao: T; rotulo: string; icone: string }

export interface RecorteDialogResultado {
  arquivo: File;
  /** Só na galeria: recortar as próximas em 1:1 centralizado, sem abrir o diálogo. */
  aplicarNasRestantes: boolean;
}

/**
 * Recorte antes do envio (perfil: só 1:1 com prévia redonda; galeria: 1:1, 4:3, 3:4 ou livre
 * com prévia do card). Fecha com o arquivo recortado ou sem valor (Cancelar/Esc).
 */
@Component({
  selector: 'app-recorte-imagem-dialog',
  imports: [
    ImageCropperComponent, MatDialogModule, MatButtonModule, MatButtonToggleModule, MatCheckboxModule,
    MatIconModule, MatProgressSpinnerModule, MatSliderModule, Botao,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recorte-imagem-dialog.html',
  styleUrl: './recorte-imagem-dialog.css',
})
export class RecorteImagemDialog {
  protected readonly data = inject<RecorteDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<RecorteImagemDialog, RecorteDialogResultado>);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly cropper = viewChild(ImageCropperComponent);

  protected readonly perfil = this.data.contexto === 'perfil';
  protected readonly loja = this.data.tema === 'loja';
  protected readonly opcoes: Proporcao[] = this.perfil ? ['1:1'] : ['1:1', '4:5', '4:3', '3:4', 'livre'];
  protected readonly botoesImagem: BotaoAcao<AcaoImagem>[] = [
    { acao: 'girar', rotulo: 'Girar 90°', icone: 'rotate_90_degrees_cw' },
    { acao: 'espelhar', rotulo: 'Espelhar', icone: 'flip' },
    { acao: 'restaurar', rotulo: 'Restaurar', icone: 'restart_alt' },
  ];
  protected readonly botoesSelecao: BotaoAcao<AcaoSelecao>[] = [
    { acao: 'cima', rotulo: 'Cima', icone: 'arrow_upward' },
    { acao: 'baixo', rotulo: 'Baixo', icone: 'arrow_downward' },
    { acao: 'esquerda', rotulo: 'Esquerda', icone: 'arrow_back' },
    { acao: 'direita', rotulo: 'Direita', icone: 'arrow_forward' },
    { acao: 'aumentar', rotulo: 'Aumentar', icone: 'zoom_out_map' },
    { acao: 'diminuir', rotulo: 'Diminuir', icone: 'zoom_in_map' },
  ];
  protected readonly restantes = this.data.total && this.data.posicao ? this.data.total - this.data.posicao : 0;
  protected readonly ladoMaximo = LADO_MAXIMO;
  protected readonly qualidade = Math.round(QUALIDADE * 100);

  readonly proporcao = signal<Proporcao>('1:1');
  readonly zoom = signal(1);
  readonly rotacao = signal(0);
  readonly espelhado = signal(false);
  /** Posição pedida pelos botões; undefined deixa o cropper decidir (centralizada). */
  readonly selecao = signal<CropperPosition | undefined>(undefined);
  readonly pronto = signal(false);
  readonly falhou = signal(false);
  readonly gerando = signal(false);
  readonly erro = signal('');
  readonly previa = signal<string | null>(null);
  readonly aplicarNasRestantes = signal(false);
  readonly anuncio = signal('');

  readonly razao = computed(() => PROPORCOES[this.proporcao()] ?? 1);
  readonly manterProporcao = computed(() => PROPORCOES[this.proporcao()] !== null);
  readonly transformacao = computed<ImageTransform>(() => ({ scale: this.zoom(), flipH: this.espelhado() }));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.trocarPrevia(null));
  }

  titulo(): string {
    if (this.perfil) return 'Ajustar foto de perfil';
    return this.data.total && this.data.total > 1 ? `Ajustar imagem ${this.data.posicao} de ${this.data.total}` : 'Ajustar imagem';
  }

  rotulo(p: Proporcao): string {
    if (p === 'livre') return 'Livre';
    return p === '4:5' ? '4:5 (card)' : p;
  }

  executar(acao: AcaoImagem): void {
    if (acao === 'girar') this.girar();
    else if (acao === 'espelhar') this.espelhar();
    else this.restaurar();
  }

  /** aria-pressed só no Espelhar (é um botão de alternar). */
  pressionado(acao: AcaoImagem): boolean | null {
    return acao === 'espelhar' ? this.espelhado() : null;
  }

  mudarProporcao(p: Proporcao): void {
    this.proporcao.set(p);
    this.selecao.set(undefined); // o cropper recentraliza ao trocar a proporção
    this.anuncio.set(`Proporção ${this.rotulo(p)}.`);
  }

  mudarZoom(valor: number): void {
    this.zoom.set(valor);
    this.anuncio.set(`Zoom ${valor.toLocaleString('pt-BR')}×.`);
  }

  girar(): void {
    this.selecao.set(undefined);
    this.rotacao.update((r) => (r + 1) % 4);
    this.anuncio.set(`Imagem girada ${this.rotacao() * 90}°.`);
  }

  espelhar(): void {
    this.espelhado.update((v) => !v);
    this.anuncio.set(this.espelhado() ? 'Imagem espelhada.' : 'Espelhamento desfeito.');
  }

  restaurar(): void {
    const recentraliza = this.proporcao() === '1:1' && this.rotacao() === 0;
    this.proporcao.set('1:1');
    this.zoom.set(1);
    this.rotacao.set(0);
    this.espelhado.set(false);
    this.selecao.set(undefined);
    // trocar proporção ou rotação já recentraliza; senão, pede ao cropper
    if (recentraliza) this.cropper()?.resetCropperPosition();
    this.anuncio.set('Ajustes restaurados.');
  }

  /** Botões de mover/aumentar/diminuir (alternativa a arrastar). */
  ajustar(acao: AcaoSelecao): void {
    const atual = this.lerSelecao();
    if (!atual) return;
    this.selecao.set(ajustarSelecao(atual.pos, atual.limite, acao));
  }

  recortado(evento: ImageCroppedEvent): void {
    this.trocarPrevia(evento.objectUrl ?? null);
  }

  async usar(): Promise<void> {
    const cropper = this.cropper();
    if (!cropper || this.gerando()) return;
    this.gerando.set(true);
    this.erro.set('');
    try {
      const resultado = await cropper.crop('blob');
      if (!resultado?.blob) throw new Error('sem imagem');
      const arquivo = await arquivoFinal(resultado.blob, this.data.arquivo.name);
      this.ref.close({ arquivo, aplicarNasRestantes: this.aplicarNasRestantes() });
    } catch {
      this.erro.set('Não foi possível gerar a imagem. Tente de novo.');
    } finally {
      this.gerando.set(false);
    }
  }

  cancelar(): void {
    this.ref.close();
  }

  /**
   * Lê a seleção como ela está na tela (o cropper também a muda ao arrastar e ao redimensionar a
   * janela, sem avisar em todos os casos). Os estilos vêm do próprio template do ngx-image-cropper.
   */
  private lerSelecao(): { pos: CropperPosition; limite: { width: number; height: number } } | null {
    const quadro = this.host.nativeElement.querySelector<HTMLElement>('.ngx-ic-cropper');
    const area = this.host.nativeElement.querySelector<HTMLElement>('.ngx-ic-overlay');
    if (!quadro || !area) return null;
    const n = (v: string) => parseFloat(v) || 0;
    const x1 = n(quadro.style.left), y1 = n(quadro.style.top);
    return {
      pos: { x1, y1, x2: x1 + n(quadro.style.width), y2: y1 + n(quadro.style.height) },
      limite: { width: n(area.style.width), height: n(area.style.height) },
    };
  }

  private trocarPrevia(url: string | null): void {
    const anterior = this.previa();
    if (anterior && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(anterior);
    this.previa.set(url);
  }
}
