import type { CropperPosition, Dimensions } from 'ngx-image-cropper';

/** Mesmas regras que o backend valida (ProcessadorImagem): tipo e tamanho do arquivo original. */
export const TIPOS_IMAGEM = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const LIMITE_IMAGEM_BYTES = 20 * 1024 * 1024;

/** Saída do recorte: lado maior até 2000 px, WebP 0,92 (JPEG 0,92 se o navegador não gerar WebP). */
export const LADO_MAXIMO = 2000;
export const QUALIDADE = 0.92;

export type ContextoRecorte = 'perfil' | 'galeria';
export type Proporcao = '1:1' | '4:5' | '4:3' | '3:4' | 'livre';

/** '4:5' é a moldura do card do catálogo (card-produto): a foto encaixa sem corte. */
export const PROPORCOES: Record<Proporcao, number | null> = { '1:1': 1, '4:5': 4 / 5, '4:3': 4 / 3, '3:4': 3 / 4, livre: null };

/** Validação feita ANTES de abrir o diálogo; cada tela mostra a mensagem que já usava. */
export function problemaImagem(arquivo: File): 'tipo' | 'tamanho' | null {
  if (!TIPOS_IMAGEM.has(arquivo.type)) return 'tipo';
  if (arquivo.size > LIMITE_IMAGEM_BYTES) return 'tamanho';
  return null;
}

/** "Tabuleiro Nogueira.JPG" → "Tabuleiro Nogueira.webp" (ou .jpg no fallback). */
export function nomeRecortado(original: string, tipo: string): string {
  const base = original.replace(/\.[^./\\]+$/, '').trim() || 'imagem';
  return `${base}.${tipo === 'image/webp' ? 'webp' : 'jpg'}`;
}

export type AcaoSelecao = 'cima' | 'baixo' | 'esquerda' | 'direita' | 'aumentar' | 'diminuir';

const PASSO_MOVER = 0.05; // 5% da área da imagem por clique
const FATOR_ZOOM = 1.1;
const LADO_MINIMO = 40;

/**
 * Alternativa a arrastar (WCAG 2.2, 2.5.7): move a seleção ou muda o tamanho dela pelo centro,
 * mantendo a proporção e sem sair da imagem. Função pura; o diálogo aplica o resultado no cropper.
 */
export function ajustarSelecao(pos: CropperPosition, limite: Dimensions, acao: AcaoSelecao): CropperPosition {
  let largura = pos.x2 - pos.x1;
  let altura = pos.y2 - pos.y1;
  let cx = pos.x1 + largura / 2;
  let cy = pos.y1 + altura / 2;

  if (acao === 'aumentar' || acao === 'diminuir') {
    const fator = acao === 'aumentar' ? FATOR_ZOOM : 1 / FATOR_ZOOM;
    // não passa do tamanho da imagem nem fica menor que o mínimo, mantendo a proporção
    const k = Math.min(fator, limite.width / largura, limite.height / altura);
    const kMin = Math.max(k, LADO_MINIMO / largura, LADO_MINIMO / altura);
    largura *= acao === 'aumentar' ? k : kMin;
    altura *= acao === 'aumentar' ? k : kMin;
  } else {
    const dx = limite.width * PASSO_MOVER;
    const dy = limite.height * PASSO_MOVER;
    if (acao === 'cima') cy -= dy;
    if (acao === 'baixo') cy += dy;
    if (acao === 'esquerda') cx -= dx;
    if (acao === 'direita') cx += dx;
  }

  const x1 = Math.min(Math.max(cx - largura / 2, 0), limite.width - largura);
  const y1 = Math.min(Math.max(cy - altura / 2, 0), limite.height - altura);
  return { x1, y1, x2: x1 + largura, y2: y1 + altura };
}

/** Desenha num canvas e codifica em WebP; se o navegador devolver outro tipo, refaz em JPEG. */
async function codificar(largura: number, altura: number, desenhar: (ctx: CanvasRenderingContext2D) => void): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível');
  desenhar(ctx);
  const webp = await paraBlob(canvas, 'image/webp');
  if (webp?.type === 'image/webp') return webp;
  // JPEG não tem transparência: fundo branco por baixo
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largura, altura);
  const jpeg = await paraBlob(canvas, 'image/jpeg');
  if (!jpeg) throw new Error('Não foi possível gerar a imagem');
  return jpeg;
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, tipo, QUALIDADE));
}

/**
 * Transforma o blob do cropper no arquivo enviado. O cropper já gera WebP 0,92 até 2000 px;
 * se o navegador não gera WebP (ele cai em PNG), converte para JPEG 0,92.
 */
export async function arquivoFinal(blob: Blob, nomeOriginal: string): Promise<File> {
  if (blob.type === 'image/webp') return new File([blob], nomeRecortado(nomeOriginal, blob.type), { type: blob.type });
  const bitmap = await createImageBitmap(blob);
  const jpeg = await codificar(bitmap.width, bitmap.height, (ctx) => ctx.drawImage(bitmap, 0, 0));
  bitmap.close();
  return new File([jpeg], nomeRecortado(nomeOriginal, jpeg.type), { type: jpeg.type });
}

/** "Aplicar 1:1 centralizado nas restantes": recorte sem diálogo, no centro da foto. */
export async function recortarCentralizado(arquivo: File, proporcao = 1): Promise<File> {
  // createImageBitmap aplica a orientação EXIF (imageOrientation: 'from-image' é o padrão)
  const bitmap = await createImageBitmap(arquivo);
  let largura = bitmap.width;
  let altura = largura / proporcao;
  if (altura > bitmap.height) {
    altura = bitmap.height;
    largura = altura * proporcao;
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(largura, altura));
  const saidaL = Math.round(largura * escala);
  const saidaA = Math.round(altura * escala);
  const sx = (bitmap.width - largura) / 2;
  const sy = (bitmap.height - altura) / 2;
  const blob = await codificar(saidaL, saidaA, (ctx) => ctx.drawImage(bitmap, sx, sy, largura, altura, 0, 0, saidaL, saidaA));
  bitmap.close();
  return new File([blob], nomeRecortado(arquivo.name, blob.type), { type: blob.type });
}
