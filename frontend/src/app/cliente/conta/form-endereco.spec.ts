import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FormEndereco } from './form-endereco';

describe('FormEndereco', () => {
  let fixture: ComponentFixture<FormEndereco>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormEndereco],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FormEndereco);
    fixture.detectChanges();
    http.expectOne('http://localhost:8080/cliente/estado').flush([]);
  });

  afterEach(() => http.verify());

  const preencher = (c: FormEndereco) =>
    c.form.setValue({ rua: 'Rua das Flores', numero: '123', complemento: '', bairro: 'Centro', cep: '01001-000', estadoId: 1, cidadeId: 1 });

  it('envia o CEP formatado ao cadastrar e emite o endereço salvo', () => {
    const c = fixture.componentInstance;
    const salvos: unknown[] = [];
    c.salvo.subscribe((e) => salvos.push(e));
    preencher(c);
    c.salvar();

    const req = http.expectOne('http://localhost:8080/me/enderecos');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.cep).toBe('01001-000');
    req.flush({ id: 9, rua: 'Rua das Flores', numero: '123', bairro: 'Centro', cep: '01001000', cidadeId: 1, cidade: 'São Paulo', codigoIbge: '3550308', estado: { id: 1, uf: 'SP', nome: 'São Paulo' }, dataCadastro: '' });
    expect(salvos).toEqual([expect.objectContaining({ id: 9 })]);
  });

  it('não duplica hífen ao preencher o CEP pela API', () => {
    const c = fixture.componentInstance;
    c.form.controls.cep.setValue('01001000');
    c.consultarCep();
    http.expectOne('http://localhost:8080/ceps/01001000').flush({ cep: '01001-000', logradouro: 'Praça da Sé', complemento: '', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP', ibge: '3550308' });
    expect(c.form.controls.cep.value).toBe('01001-000');
    http.expectOne('http://localhost:8080/cliente/cidade/codigo-ibge/3550308').flush({ id: 1, nome: 'São Paulo', codigoIbge: '3550308', estadoId: 1, uf: 'SP', estadoNome: 'São Paulo' });
    http.expectOne('http://localhost:8080/cliente/cidade/estado/1').flush([]);
  });

  it('422 leva a mensagem para o campo certo', () => {
    const c = fixture.componentInstance;
    preencher(c);
    c.salvar();
    http.expectOne('http://localhost:8080/me/enderecos').flush(
      { detail: 'Erro de validação', errors: [{ field: 'create.dto.numero', message: 'numero é obrigatório' }] },
      { status: 422, statusText: 'Unprocessable Entity' });
    expect(c.form.controls.numero.getError('apiError')).toBe('numero é obrigatório');
    expect(c.retorno()).toBeNull();
  });
});
