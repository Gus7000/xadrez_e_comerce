import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { RecorteImagemService } from '../../shared/recorte/recorte-imagem.service';
import { FotoPerfil } from './foto-perfil';

describe('FotoPerfil (admin): recorte antes do envio', () => {
  let fixture: ComponentFixture<FotoPerfil>;
  let http: HttpTestingController;
  let abrir: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    abrir = vi.fn();
    await TestBed.configureTestingModule({
      imports: [FotoPerfil],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: RecorteImagemService, useValue: { abrir } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FotoPerfil);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function escolher(arquivo: File): void {
    const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [arquivo], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  it('abre o recorte 1:1 e envia o arquivo recortado em PUT /me/foto', () => {
    const recortado = new File(['webp'], 'eu.webp', { type: 'image/webp' });
    abrir.mockReturnValue(of({ arquivo: recortado, aplicarNasRestantes: false }));
    const original = new File(['jpg'], 'eu.jpg', { type: 'image/jpeg' });
    escolher(original);

    expect(abrir).toHaveBeenCalledWith(original, 'perfil');
    const req = http.expectOne('http://localhost:8080/me/foto');
    expect(req.request.method).toBe('PUT');
    const enviado = (req.request.body as FormData).get('arquivo') as File;
    expect(enviado.name).toBe('eu.webp');
    expect(enviado.type).toBe('image/webp');
    req.flush({ id: 1, url: '/imagens/1', principal: true, ordem: 0, tamanho: 4 });
  });

  it('cancelar o recorte não envia nada', () => {
    abrir.mockReturnValue(of(undefined));
    escolher(new File(['jpg'], 'eu.jpg', { type: 'image/jpeg' }));
    expect(abrir).toHaveBeenCalled();
    http.expectNone('http://localhost:8080/me/foto');
  });

  it('formato inválido não abre o recorte', () => {
    escolher(new File(['gif'], 'eu.gif', { type: 'image/gif' }));
    expect(abrir).not.toHaveBeenCalled();
    http.expectNone(() => true);
  });
});
