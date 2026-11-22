import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { EnderecosCliente } from './enderecos-cliente';

describe('EnderecosCliente', () => {
  let fixture: ComponentFixture<EnderecosCliente>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EnderecosCliente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EnderecosCliente);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('envia o CEP sem hífen ao cadastrar o endereço', () => {
    http.expectOne('http://localhost:8080/cliente/estado').flush([]);
    http.expectOne('http://localhost:8080/me/enderecos').flush([]);

    const component = fixture.componentInstance;
    component.editandoId.set(null);
    component.form.setValue({
      rua: 'Rua das Flores',
      numero: '123',
      complemento: '',
      bairro: 'Centro',
      cep: '01001-000',
      estadoId: 1,
      cidadeId: 1,
    });

    component.salvar();

    const req = http.expectOne('http://localhost:8080/me/enderecos');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.cep).toBe('01001-000');
    req.flush({
      id: 1,
      rua: 'Rua das Flores',
      numero: '123',
      complemento: '',
      bairro: 'Centro',
      cep: '01001000',
      cidadeId: 1,
      cidade: 'São Paulo',
      codigoIbge: '3550308',
      estado: { id: 1, uf: 'SP', nome: 'São Paulo' },
    });
    http.expectOne('http://localhost:8080/me/enderecos').flush([]);
  });

  it('não duplica hífen ao preencher o CEP pela API', () => {
    http.expectOne('http://localhost:8080/cliente/estado').flush([]);
    http.expectOne('http://localhost:8080/me/enderecos').flush([]);

    const component = fixture.componentInstance;
    component.form.controls.cep.setValue('01001000');
    component.consultarCep();

    const req = http.expectOne('http://localhost:8080/ceps/01001000');
    req.flush({
      cep: '01001-000',
      logradouro: 'Praça da Sé',
      complemento: '',
      bairro: 'Sé',
      localidade: 'São Paulo',
      uf: 'SP',
      ibge: '3550308',
    });

    expect(component.form.controls.cep.value).toBe('01001-000');

    http.expectOne('http://localhost:8080/cliente/cidade/codigo-ibge/3550308').flush({
      id: 1,
      nome: 'São Paulo',
      codigoIbge: '3550308',
      estadoId: 1,
      uf: 'SP',
      estadoNome: 'São Paulo',
    });
    http.expectOne('http://localhost:8080/cliente/cidade/estado/1').flush([]);
  });
});
