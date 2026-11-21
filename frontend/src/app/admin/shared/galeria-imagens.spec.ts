import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GaleriaImagens } from './galeria-imagens';

describe('GaleriaImagens', () => {
  let fixture: ComponentFixture<GaleriaImagens>;
  let component: GaleriaImagens;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GaleriaImagens],
      providers: [provideHttpClient(), provideHttpClientTesting()],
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
});
