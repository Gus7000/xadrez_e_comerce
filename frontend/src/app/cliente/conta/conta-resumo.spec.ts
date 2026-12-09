import { HttpErrorResponse } from '@angular/common/http';
import { mensagemSalvarPerfil } from './conta-resumo';

describe('mensagemSalvarPerfil', () => {
  it('500 vira mensagem amigável, sem expor o status', () => {
    const msg = mensagemSalvarPerfil(new HttpErrorResponse({ status: 500, error: null }));
    expect(msg).toBe('Não foi possível salvar. Confira o CPF ou tente mais tarde.');
    expect(msg).not.toContain('500');
  });

  it('400 de validação mostra a mensagem da API', () => {
    const e = new HttpErrorResponse({ status: 400, error: { detail: 'x', errors: [{ field: 'cpf', message: 'CPF inválido' }] } });
    expect(mensagemSalvarPerfil(e)).toBe('CPF inválido');
  });
});
