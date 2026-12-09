import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { errosNoForm, mensagemLoja, nomeDoCampo } from './erro-loja';

const erro = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('erros da loja', () => {
  it('nome do campo é o último trecho do caminho, sem índice', () => {
    expect(nomeDoCampo('atualizarPerfil.dto.cpf')).toBe('cpf');
    expect(nomeDoCampo('criar.dto.items[0]')).toBe('items');
  });

  it('422 põe cada mensagem embaixo do campo certo e não repete no topo', () => {
    const form = new FormGroup({ nome: new FormControl(''), cpf: new FormControl('') });
    const e = erro(422, { detail: 'Erro de validação', errors: [{ field: 'atualizarPerfil.dto.cpf', message: 'CPF inválido.' }] });
    const campos = errosNoForm(form, e);
    expect(campos).toEqual(['cpf']);
    expect(form.controls.cpf.getError('apiError')).toBe('CPF inválido.');
    expect(mensagemLoja(e, 'padrão', campos)).toBeNull();
  });

  it('422 de campo que não está na tela vira mensagem geral; sem errors, o detail', () => {
    const e = erro(422, { detail: 'Erro de validação', errors: [{ field: 'x.dto.items', message: 'items não pode ser vazio' }] });
    expect(mensagemLoja(e, 'padrão', [])).toBe('items não pode ser vazio');
    expect(mensagemLoja(erro(422, { detail: 'Corpo inválido' }), 'padrão')).toBe('Corpo inválido');
  });

  it('409 vai para o campo indicado (CPF)', () => {
    const form = new FormGroup({ cpf: new FormControl('') });
    const campos = errosNoForm(form, erro(409, { detail: 'Este CPF já está cadastrado em outra conta.' }), { 409: 'cpf' });
    expect(campos).toEqual(['cpf']);
    expect(form.controls.cpf.getError('apiError')).toBe('Este CPF já está cadastrado em outra conta.');
  });

  it('400/404/409 mostram o detail (ou o corpo em texto); 5xx nunca mostra "Erro interno"', () => {
    expect(mensagemLoja(erro(400, { detail: 'Cupom expirado.' }), 'padrão')).toBe('Cupom expirado.');
    expect(mensagemLoja(erro(404, { detail: 'Pedido não encontrado' }), 'padrão')).toBe('Pedido não encontrado');
    expect(mensagemLoja(erro(400, 'Complete nome, CPF e telefone em Minha conta.'), 'padrão')).toBe('Complete nome, CPF e telefone em Minha conta.');
    const m = mensagemLoja(erro(500, { detail: 'Erro interno (500)' }), 'Tente mais tarde.');
    expect(m).toBe('Tente mais tarde.');
  });
});
