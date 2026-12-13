import { ajustarSelecao, arquivoFinal, nomeRecortado, problemaImagem } from './recorte-imagem';

describe('recorte-imagem (funções puras)', () => {
  it('valida tipo e tamanho como o backend (JPEG, PNG, WebP até 20 MB)', () => {
    expect(problemaImagem(new File(['x'], 'a.png', { type: 'image/png' }))).toBeNull();
    expect(problemaImagem(new File(['x'], 'a.gif', { type: 'image/gif' }))).toBe('tipo');
    const grande = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
    Object.defineProperty(grande, 'size', { value: 20 * 1024 * 1024 + 1 });
    expect(problemaImagem(grande)).toBe('tamanho');
  });

  it('mantém o nome do arquivo e troca a extensão pela do formato gerado', () => {
    expect(nomeRecortado('Tabuleiro Nogueira.JPG', 'image/webp')).toBe('Tabuleiro Nogueira.webp');
    expect(nomeRecortado('foto.perfil.png', 'image/jpeg')).toBe('foto.perfil.jpg');
    expect(nomeRecortado('.png', 'image/webp')).toBe('imagem.webp');
  });

  it('move a seleção 5% sem sair da imagem', () => {
    const limite = { width: 400, height: 300 };
    expect(ajustarSelecao({ x1: 50, y1: 0, x2: 350, y2: 300 }, limite, 'direita')).toEqual({ x1: 70, y1: 0, x2: 370, y2: 300 });
    // já encostada no topo: não sobe
    expect(ajustarSelecao({ x1: 50, y1: 0, x2: 350, y2: 300 }, limite, 'cima')).toEqual({ x1: 50, y1: 0, x2: 350, y2: 300 });
    expect(ajustarSelecao({ x1: 390, y1: 0, x2: 400, y2: 10 }, limite, 'direita').x2).toBe(400);
  });

  it('aumenta e diminui pelo centro mantendo a proporção, até o tamanho da imagem', () => {
    const limite = { width: 400, height: 300 };
    const menor = ajustarSelecao({ x1: 100, y1: 50, x2: 300, y2: 250 }, limite, 'diminuir');
    expect(menor.x2 - menor.x1).toBeCloseTo(181.82, 1);
    expect(menor.x2 - menor.x1).toBeCloseTo(menor.y2 - menor.y1, 5);
    expect((menor.x1 + menor.x2) / 2).toBeCloseTo(200, 5);
    // a seleção 300x300 já ocupa a altura toda: não cresce mais
    const maxima = ajustarSelecao({ x1: 50, y1: 0, x2: 350, y2: 300 }, limite, 'aumentar');
    expect(maxima).toEqual({ x1: 50, y1: 0, x2: 350, y2: 300 });
  });

  it('usa o WebP gerado pelo cropper sem reprocessar', async () => {
    const blob = new Blob(['webp'], { type: 'image/webp' });
    const arquivo = await arquivoFinal(blob, 'Kit Staunton.png');
    expect(arquivo.name).toBe('Kit Staunton.webp');
    expect(arquivo.type).toBe('image/webp');
    expect(arquivo.size).toBe(4);
  });
});
