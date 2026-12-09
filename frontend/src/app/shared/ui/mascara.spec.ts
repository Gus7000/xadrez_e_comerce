import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Mascara, mascarar } from './mascara';

@Component({
  imports: [ReactiveFormsModule, Mascara],
  template: `<input [formControl]="cpf" gbMascara="cpf"><input [formControl]="tel" gbMascara="telefone">`,
})
class Host {
  readonly cpf = new FormControl('52998224725');
  readonly tel = new FormControl('');
}

describe('gbMascara', () => {
  it('uma função só para CPF e telefone', () => {
    expect(mascarar('cpf', '52998224725')).toBe('529.982.247-25');
    expect(mascarar('telefone', '63984439732')).toBe('(63) 98443-9732');
  });

  it('formata o valor inicial, o que vem da API (reset) e o digitado', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const [cpf, tel] = (f.nativeElement as HTMLElement).querySelectorAll('input');
    expect(f.componentInstance.cpf.value).toBe('529.982.247-25');
    expect(cpf.value).toBe('529.982.247-25');

    f.componentInstance.tel.reset('63984439732'); // GET /me devolve só dígitos
    expect(tel.value).toBe('(63) 98443-9732');

    tel.value = '6332151234';
    tel.dispatchEvent(new Event('input'));
    expect(f.componentInstance.tel.value).toBe('(63) 3215-1234');
    expect(tel.getAttribute('inputmode')).toBe('tel');
  });
});
