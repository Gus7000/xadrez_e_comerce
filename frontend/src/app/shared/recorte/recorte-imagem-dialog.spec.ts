import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ImageCroppedEvent, ImageCropperComponent } from 'ngx-image-cropper';
import { TIMEOUT_AXE, violacoesAxe } from '../../../testing/axe';
import { RecorteDialogData, RecorteImagemDialog } from './recorte-imagem-dialog';

vi.setConfig({ testTimeout: TIMEOUT_AXE });

/**
 * O jsdom não decodifica imagens nem tem canvas: o carregamento real do cropper foi verificado no
 * navegador. Aqui o cropper fica "pronto" pelo próprio evento dele (cropperReady) e o crop() é simulado.
 */
describe('RecorteImagemDialog', () => {
  let fixture: ComponentFixture<RecorteImagemDialog>;
  let fechar: ReturnType<typeof vi.fn>;

  async function criar(data: Partial<RecorteDialogData> = {}): Promise<ImageCropperComponent> {
    fechar = vi.fn();
    await TestBed.configureTestingModule({
      imports: [RecorteImagemDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { arquivo: new File(['x'], 'Tabuleiro.JPG', { type: 'image/jpeg' }), contexto: 'galeria', ...data } },
        { provide: MatDialogRef, useValue: { close: fechar } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RecorteImagemDialog);
    await fixture.whenStable();
    const cropper = cropperAtual();
    vi.spyOn(cropper, 'resetCropperPosition').mockImplementation(() => undefined);
    cropper.cropperReady.emit({ width: 400, height: 300 });
    await fixture.whenStable();
    return cropper;
  }

  const cropperAtual = () => fixture.debugElement.query(By.directive(ImageCropperComponent)).componentInstance as ImageCropperComponent;
  const botao = (texto: string) => (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[])
    .find((b) => b.textContent!.trim().endsWith(texto))!;

  it('galeria: abre em 1:1 e troca a proporção para 4:5 (card), 4:3, 3:4 e livre', async () => {
    const cropper = await criar();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Ajustar imagem');
    const opcoes = Array.from(fixture.nativeElement.querySelectorAll('mat-button-toggle') as NodeListOf<HTMLElement>).map((t) => t.textContent!.trim());
    expect(opcoes).toEqual(['1:1', '4:5 (card)', '4:3', '3:4', 'Livre']);
    expect(fixture.nativeElement.querySelector('mat-button-toggle-checked, .mat-button-toggle-checked').textContent.trim()).toBe('1:1');
    expect(cropper.aspectRatio).toBe(1);
    expect(cropper.maintainAspectRatio).toBe(true);
    expect(cropper.roundCropper).toBe(false);

    botao('4:5 (card)').click();
    await fixture.whenStable();
    expect(cropper.aspectRatio).toBeCloseTo(4 / 5);
    expect(cropper.maintainAspectRatio).toBe(true);

    botao('4:3').click();
    await fixture.whenStable();
    expect(cropper.aspectRatio).toBeCloseTo(4 / 3);
    expect(fixture.nativeElement.querySelector('[aria-live]').textContent).toContain('Proporção 4:3');

    botao('3:4').click();
    await fixture.whenStable();
    expect(cropper.aspectRatio).toBeCloseTo(3 / 4);

    botao('Livre').click();
    await fixture.whenStable();
    expect(cropper.maintainAspectRatio).toBe(false);

    botao('Restaurar').click();
    await fixture.whenStable();
    expect(cropper.aspectRatio).toBe(1);
    expect(cropper.maintainAspectRatio).toBe(true);
  });

  it('perfil: só 1:1, seleção redonda e prévia de avatar', async () => {
    const cropper = await criar({ contexto: 'perfil' });
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Ajustar foto de perfil');
    expect(fixture.nativeElement.querySelectorAll('mat-button-toggle').length).toBe(0);
    expect(cropper.roundCropper).toBe(true);
    expect(cropper.aspectRatio).toBe(1);

    cropper.imageCropped.emit({ objectUrl: 'blob:previa', width: 1, height: 1 } as ImageCroppedEvent);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.previa .avatar img').getAttribute('src')).toBe('blob:previa');
  });

  it('"Usar imagem" gera o arquivo WebP com nome coerente e devolve ao fechar', async () => {
    const cropper = await criar({ posicao: 1, total: 3 });
    const crop = vi.spyOn(cropper, 'crop').mockResolvedValue({
      blob: new Blob(['webp'], { type: 'image/webp' }), width: 2000, height: 2000,
    } as ImageCroppedEvent as never);
    expect(fixture.nativeElement.querySelector('mat-checkbox').textContent).toContain('Aplicar 1:1 centralizado nas 2 restantes');

    botao('Usar imagem').click();
    await vi.waitFor(() => expect(fechar).toHaveBeenCalled());

    expect(crop).toHaveBeenCalledWith('blob');
    const resultado = fechar.mock.calls[0][0];
    expect(resultado.arquivo).toBeInstanceOf(File);
    expect(resultado.arquivo.name).toBe('Tabuleiro.webp');
    expect(resultado.arquivo.type).toBe('image/webp');
    expect(resultado.aplicarNasRestantes).toBe(false);
    // as opções de saída pedidas ao cropper: WebP 0,92, lado maior até 2000 px, sem ampliar
    expect(cropper.format).toBe('webp');
    expect(cropper.imageQuality).toBe(92);
    expect(cropper.resizeToWidth).toBe(2000);
    expect(cropper.resizeToHeight).toBe(2000);
    expect(cropper.onlyScaleDown).toBe(true);
  });

  it('"Cancelar" fecha sem arquivo e sem recortar', async () => {
    const cropper = await criar();
    const crop = vi.spyOn(cropper, 'crop');
    botao('Cancelar').click();
    expect(fechar).toHaveBeenCalledWith();
    expect(crop).not.toHaveBeenCalled();
  });

  it('falha ao gerar mantém o diálogo aberto com mensagem', async () => {
    const cropper = await criar();
    vi.spyOn(cropper, 'crop').mockResolvedValue(null as never);
    botao('Usar imagem').click();
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível gerar'));
    expect(fechar).not.toHaveBeenCalled();
  });

  it('controles com rótulo de texto e sem violações de acessibilidade', async () => {
    await criar({ posicao: 1, total: 2 });
    for (const rotulo of ['Girar 90°', 'Espelhar', 'Restaurar', 'Cima', 'Baixo', 'Esquerda', 'Direita', 'Aumentar', 'Diminuir']) {
      expect(botao(rotulo), rotulo).toBeTruthy();
      expect(botao(rotulo).disabled).toBe(false);
    }
    expect(await violacoesAxe(fixture.nativeElement)).toEqual([]);
  });

  it('admin: botões do Material (o visual do painel não muda)', async () => {
    await criar();
    const botoes = Array.from(fixture.nativeElement.querySelectorAll('mat-dialog-actions button, .botoes button')) as HTMLElement[];
    expect(botoes.length).toBe(11);
    expect(botoes.every((b) => b.classList.contains('mat-mdc-button-base'))).toBe(true);
    expect(fixture.nativeElement.querySelector('.gb-botao')).toBeNull();
  });

  it('loja: botões gbBotao (DESIGN.md), Usar imagem primário e Cancelar secundário', async () => {
    const cropper = await criar({ tema: 'loja' });
    const botoes = Array.from(fixture.nativeElement.querySelectorAll('mat-dialog-actions button, .botoes button')) as HTMLElement[];
    expect(botoes.length).toBe(11);
    expect(botoes.every((b) => b.classList.contains('gb-botao'))).toBe(true);
    expect(fixture.nativeElement.querySelector('.mat-mdc-button-base:not(.mat-button-toggle-button)')).toBeNull();
    expect(botao('Usar imagem').classList).toContain('gb-botao-primario');
    expect(botao('Cancelar').classList).toContain('gb-botao-secundario');
    expect(botao('Espelhar').getAttribute('aria-pressed')).toBe('false');

    // continua funcionando igual: ação, cancelar e gerar
    botao('Espelhar').click();
    await fixture.whenStable();
    expect(botao('Espelhar').getAttribute('aria-pressed')).toBe('true');
    expect(cropper.transform?.flipH).toBe(true);

    vi.spyOn(cropper, 'crop').mockResolvedValue({ blob: new Blob(['w'], { type: 'image/webp' }), width: 1, height: 1 } as ImageCroppedEvent as never);
    botao('Usar imagem').click();
    await vi.waitFor(() => expect(fechar).toHaveBeenCalled());
    expect(fechar.mock.calls[0][0].arquivo.name).toBe('Tabuleiro.webp');
    expect(await violacoesAxe(fixture.nativeElement)).toEqual([]);
  });
});
