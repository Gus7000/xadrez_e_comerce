import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ImagemUrlPipe } from '../core/imagem-url.pipe';
import { ImagemService } from './imagem.service';

describe('ImagemService', () => {
  let service: ImagemService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ImagemService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ImagemService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia uma imagem em multipart para o dono correto', () => {
    const arquivo = new File(['conteudo'], 'tabuleiro.png', { type: 'image/png' });
    service.enviar('tabuleiro', 7, arquivo).subscribe();

    const req = http.expectOne('http://localhost:8080/admin/tabuleiro/7/imagens');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    const enviado = (req.request.body as FormData).get('arquivo') as File;
    expect(enviado.name).toBe('tabuleiro.png');
    expect(enviado.type).toBe('image/png');
    req.flush({ id: 1, url: '/imagens/1', principal: true, ordem: 0, tamanho: 10 });
  });

  it('usa PATCH para definir principal e DELETE para excluir', () => {
    service.definirPrincipal('jogo-xadrez', 3, 8).subscribe();
    const principal = http.expectOne('http://localhost:8080/admin/jogo-xadrez/3/imagens/8/principal');
    expect(principal.request.method).toBe('PATCH');
    principal.flush({ id: 8, url: '/imagens/8', principal: true, ordem: 0, tamanho: 10 });

    service.excluir('jogo-xadrez', 3, 8).subscribe();
    const exclusao = http.expectOne('http://localhost:8080/admin/jogo-xadrez/3/imagens/8');
    expect(exclusao.request.method).toBe('DELETE');
    exclusao.flush(null);
  });

  it('constrói URL da API sem duplicar barras', () => {
    expect(service.url('/imagens/9')).toBe('http://localhost:8080/imagens/9');
    expect(service.url('imagens/9')).toBe('http://localhost:8080/imagens/9');
    expect(service.url('https://cdn.exemplo/imagem.webp')).toBe('https://cdn.exemplo/imagem.webp');
  });
});

describe('ImagemUrlPipe', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ImagemService, provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('transforma URL relativa em URL servida pelo Quarkus', () => {
    const pipe = TestBed.runInInjectionContext(() => new ImagemUrlPipe());
    expect(pipe.transform('/imagens/4')).toBe('http://localhost:8080/imagens/4');
    expect(pipe.transform(null)).toBeNull();
  });
});
