import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MeService } from './me.service';

describe('MeService', () => {
  let service: MeService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(MeService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carregar() guarda a foto do /me no signal compartilhado', () => {
    service.carregar();
    http.expectOne('http://localhost:8080/me').flush({ id: 1, email: 'a@b', nome: 'A', fotoUrl: '/imagens/7' });
    expect(service.fotoUrl()).toBe('/imagens/7');
  });

  it('falha passageira não apaga a foto já conhecida', () => {
    service.fotoUrl.set('/imagens/7');
    service.carregar();
    http.expectOne('http://localhost:8080/me').flush(null, { status: 503, statusText: 'Service Unavailable' });
    expect(service.fotoUrl()).toBe('/imagens/7');
  });

  it('sessão inválida (401) limpa a foto', () => {
    service.fotoUrl.set('/imagens/7');
    service.carregar();
    http.expectOne('http://localhost:8080/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(service.fotoUrl()).toBeNull();
  });
});
