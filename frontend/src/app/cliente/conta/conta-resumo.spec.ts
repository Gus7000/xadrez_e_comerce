import { HttpErrorResponse } from '@angular/common/http';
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
