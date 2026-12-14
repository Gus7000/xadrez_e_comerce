import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RecorteImagemService } from '../../shared/recorte/recorte-imagem.service';
import { ContaResumo } from './conta-resumo';
import { mensagemSalvarPerfil } from './form-perfil';

const erro = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('mensagemSalvarPerfil', () => {
  it('500 vira mensagem amigável, sem expor o status', () => {
    const msg = mensagemSalvarPerfil(erro(500, null))!;
    expect(msg).toBe('Não foi possível salvar. Confira o CPF ou tente mais tarde.');
    expect(msg).not.toContain('500');
  });

  it('502 (Keycloak fora) vira mensagem amigável', () => {
    expect(mensagemSalvarPerfil(erro(502, { detail: 'x' }))).toBe('Não foi possível atualizar seu perfil agora. Tente novamente em instantes.');
  });

  it('422 com todos os erros já nos campos não repete a mensagem; sem campo, mostra o detail', () => {
    const e = erro(422, { detail: 'Erro de validação', errors: [{ field: 'atualizarPerfil.dto.cpf', message: 'CPF inválido. Confira os 11 dígitos.' }] });
    expect(mensagemSalvarPerfil(e, ['cpf'])).toBeNull();
    expect(mensagemSalvarPerfil(e, [])).toBe('CPF inválido. Confira os 11 dígitos.');
    expect(mensagemSalvarPerfil(erro(422, { detail: 'Corpo inválido' }))).toBe('Corpo inválido');
  });

  it('409 vai para o campo CPF', () => {
    const e = erro(409, { detail: 'Este CPF já está cadastrado em outra conta.' });
    expect(mensagemSalvarPerfil(e, ['cpf'])).toBeNull();
  });
});

describe('ContaResumo: recorte da foto de perfil', () => {
  let fixture: ComponentFixture<ContaResumo>;
  let http: HttpTestingController;
  let abrir: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    abrir = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ContaResumo],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), { provide: RecorteImagemService, useValue: { abrir } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ContaResumo);
    http.expectOne('http://localhost:8080/me').flush({ nome: 'Ana', email: 'ana@exemplo.test', fotoUrl: null, cadastroCompleto: true });
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function escolher(arquivo: File): void {
    const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [arquivo], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  it('abre o recorte com o tema da loja e envia o recortado', async () => {
    const recortado = new File(['webp'], 'ana.webp', { type: 'image/webp' });
    abrir.mockReturnValue(of({ arquivo: recortado, aplicarNasRestantes: false }));
    const original = new File(['png'], 'ana.png', { type: 'image/png' });
    escolher(original);

    expect(abrir).toHaveBeenCalledWith(original, 'perfil', { tema: 'loja' });
    const req = http.expectOne('http://localhost:8080/me/foto');
    const enviado = (req.request.body as FormData).get('arquivo') as File;
    expect(enviado.name).toBe('ana.webp');
    expect(enviado.type).toBe('image/webp');
    req.flush({ id: 2, url: '/imagens/2', principal: true, ordem: 0, tamanho: 4 });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Foto atualizada.');
  });

  it('cancelar não envia; arquivo grande mostra a mensagem de sempre sem abrir o recorte', async () => {
    abrir.mockReturnValue(of(undefined));
    escolher(new File(['png'], 'ana.png', { type: 'image/png' }));
    http.expectNone('http://localhost:8080/me/foto');

    abrir.mockClear();
    const grande = new File(['x'], 'g.jpg', { type: 'image/jpeg' });
    Object.defineProperty(grande, 'size', { value: 21 * 1024 * 1024 });
    escolher(grande);
    await fixture.whenStable();
    expect(abrir).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Arquivo muito grande. Escolha uma imagem de até 20 MB.');
  });
});
