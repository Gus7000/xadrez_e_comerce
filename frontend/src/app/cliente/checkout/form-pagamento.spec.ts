import { TestBed } from '@angular/core/testing';
import { FormPagamento } from './form-pagamento';

describe('FormPagamento', () => {
  const criar = () => TestBed.createComponent(FormPagamento).componentInstance;

  it('Pix e boleto mandam só o tipo', () => {
    const f = criar();
    f.escolher('PIX');
    expect(f.dados()).toEqual({ tipo: 'PIX' });
    f.escolher('BOLETO');
    expect(f.dados()).toEqual({ tipo: 'BOLETO' });
  });

  it('cartão de crédito manda só os campos do DTO, número sem espaços', () => {
    const f = criar();
    f.escolher('CARTAO_CREDITO');
    expect(f.dados()).toBeNull();
    f.cartao.patchValue({ bandeira: 'Visa', parcelas: 3, banco: 'Ignorado', nomeTitular: ' Ana ', numeroCartao: '4111 1111 1111 1111', cvv: '123' });
    expect(f.dados()).toEqual({ tipo: 'CARTAO_CREDITO', bandeira: 'Visa', parcelas: 3, nomeTitular: 'Ana', numeroCartao: '4111111111111111', cvv: '123' });
  });

  it('cartão de débito pede banco e não manda bandeira nem parcelas', () => {
    const f = criar();
    f.escolher('CARTAO_DEBITO');
    f.cartao.patchValue({ banco: 'Banco X', nomeTitular: 'Ana', numeroCartao: '5555555555554444', cvv: '321' });
    expect(f.dados()).toEqual({ tipo: 'CARTAO_DEBITO', banco: 'Banco X', nomeTitular: 'Ana', numeroCartao: '5555555555554444', cvv: '321' });
  });

  it('não grava nada no navegador', () => {
    localStorage.clear();
    sessionStorage.clear();
    const f = criar();
    f.escolher('CARTAO_CREDITO');
    f.cartao.patchValue({ bandeira: 'Visa', nomeTitular: 'Ana', numeroCartao: '4111111111111111', cvv: '123' });
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
