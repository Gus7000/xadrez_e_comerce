import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RecorteImagemService } from '../../shared/recorte/recorte-imagem.service';
import { GaleriaImagens } from './galeria-imagens';

describe('GaleriaImagens', () => {
  let fixture: ComponentFixture<GaleriaImagens>;
  let component: GaleriaImagens;
  let http: HttpTestingController;
  let recortarFila: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    recortarFila = vi.fn();
    await TestBed.configureTestingModule({
      imports: [GaleriaImagens],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: RecorteImagemService, useValue: { recortarFila } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GaleriaImagens);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('dono', 'tabuleiro');
  });

  afterEach(() => http.verify());

  it('não chama a API ao apenas selecionar um arquivo', () => {
    fixture.componentRef.setInput('donoId', null);
    fixture.detectChanges();
    component.adicionarPendentes([new File(['imagem'], 'tabuleiro.png', { type: 'image/png' })]);
    component.principalPendente.set(null);

    expect(component.pendentes().length).toBe(1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.item').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.preparando')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.preparando mat-spinner')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.item img.oculta')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.preparando')?.textContent).toContain('Preparando prévia');

    fixture.nativeElement.querySelector('.item img').dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.preparando')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.item img.oculta')).not.toBeNull();
    http.expectNone(() => true);
  });

  it('só envia ao executar commit após o registro possuir um id', () => {
    fixture.componentRef.setInput('donoId', null);
    fixture.detectChanges();
    component.adicionarPendentes([new File(['imagem'], 'tabuleiro.png', { type: 'image/png' })]);
    component.principalPendente.set(null);

    let concluido = false;
    component.commit(42).subscribe(() => concluido = true);

    const req = http.expectOne('http://localhost:8080/admin/tabuleiro/42/imagens');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    req.flush({ id: 8, url: '/imagens/8', principal: true, ordem: 0, tamanho: 6 });

    expect(concluido).toBe(true);
  });

  it('arquivos escolhidos passam pelo recorte antes de virar pendentes', async () => {
    fixture.componentRef.setInput('donoId', null);
    fixture.detectChanges();
    const original = new File(['original'], 'kit.png', { type: 'image/png' });
    const recortado = new File(['recortado'], 'kit.webp', { type: 'image/webp' });
    recortarFila.mockResolvedValue({ arquivos: [recortado], falhas: 0 });

    const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [original], configurable: true });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(component.pendentes().length).toBe(1));

    expect(recortarFila).toHaveBeenCalledWith([original]);
    expect(component.pendentes()[0].arquivo).toBe(recortado);
    expect(component.recortando()).toBe(false);
    http.expectNone(() => true);
  });

  it('valida tipo e limite antes de abrir o recorte e não adiciona o que foi cancelado', async () => {
    fixture.componentRef.setInput('donoId', null);
    fixture.detectChanges();
    recortarFila.mockResolvedValue({ arquivos: [], falhas: 0 });
    const png = (n: number) => new File(['x'], `f${n}.png`, { type: 'image/png' });

    await component.escolherArquivos([new File(['x'], 'a.gif', { type: 'image/gif' })]);
    expect(recortarFila).not.toHaveBeenCalled();

    await component.escolherArquivos([1, 2, 3, 4, 5, 6].map(png));
    // só as 5 que cabem vão para o diálogo
    expect(recortarFila.mock.calls[0][0].length).toBe(5);
    // todas canceladas: nada pendente, nada enviado
    expect(component.pendentes().length).toBe(0);
    http.expectNone(() => true);
  });
});
