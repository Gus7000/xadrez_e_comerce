import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../services/auth.service';
import { authInterceptor, exigeToken } from './auth-interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { tokenValido: () => Promise.resolve('token-teste') } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  // O token vem de uma Promise: espera a microtask antes de procurar a requisição.
  const aguardarToken = () => new Promise((resolve) => setTimeout(resolve));

  it('envia o Bearer no GET /me (perfil e foto do topo), sem barra no fim', async () => {
    http.get('http://localhost:8080/me').subscribe();
    await aguardarToken();
    const req = backend.expectOne('http://localhost:8080/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-teste');
    req.flush({});
  });

  it('envia o Bearer nas sub-rotas de /me e /admin', async () => {
    http.put('http://localhost:8080/me/foto', null).subscribe();
    http.get('http://localhost:8080/admin/usuarios').subscribe();
    await aguardarToken();
    for (const url of ['http://localhost:8080/me/foto', 'http://localhost:8080/admin/usuarios']) {
      const req = backend.expectOne(url);
      expect(req.request.headers.get('Authorization')).toBe('Bearer token-teste');
      req.flush({});
    }
  });

  it('não envia token para rotas públicas', () => {
    http.get('http://localhost:8080/imagens/7').subscribe();
    const req = backend.expectOne('http://localhost:8080/imagens/7');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('compara o caminho por segmento', () => {
    expect(exigeToken('http://localhost:8080/me')).toBe(true);
    expect(exigeToken('http://localhost:8080/me?x=1')).toBe(true);
    expect(exigeToken('http://localhost:8080/me/lista-desejos')).toBe(true);
    expect(exigeToken('http://localhost:8080/ceps/77000000')).toBe(true);
    expect(exigeToken('http://localhost:8080/meus-dados')).toBe(false);
    expect(exigeToken('http://localhost:8080/cliente/jogo-xadrez')).toBe(false);
    expect(exigeToken('http://localhost:8080/imagens/1')).toBe(false);
  });

  it('desconta o prefixo /api do build de produção', () => {
    expect(exigeToken('/api/me', '/api')).toBe(true);
    expect(exigeToken('/api/admin/usuarios', '/api')).toBe(true);
    expect(exigeToken('https://loja.exemplo/api/ceps/77000000', '/api')).toBe(true);
    expect(exigeToken('/api/cliente/jogo-xadrez', '/api')).toBe(false);
    expect(exigeToken('/api/imagens/1', '/api')).toBe(false);
    expect(exigeToken('/apiadmin/x', '/api')).toBe(false);
  });
});
