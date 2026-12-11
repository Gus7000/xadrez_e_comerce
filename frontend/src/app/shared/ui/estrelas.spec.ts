import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TIMEOUT_AXE, violacoesAxe } from '../../../testing/axe';
import { Estrelas, arredondarMeia, rotuloEstrelas } from './estrelas';

// O axe é lento na primeira execução de cada worker (vale só para este arquivo).
vi.setConfig({ testTimeout: TIMEOUT_AXE });

@Component({
  imports: [Estrelas, ReactiveFormsModule],
  template: `
    <gb-estrelas [valor]="media()" tamanho="p" />
    <span id="rotulo-nota">Sua nota</span>
    <gb-estrelas modo="entrada" rotuloId="rotulo-nota" [formControl]="nota" />
  `,
})
class Hospedeiro {
  readonly media = signal<number | null>(4.5);
  readonly nota = new FormControl<number | null>(null, Validators.required);
}

describe('gb-estrelas', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let root: HTMLElement;

  async function atualizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const exibicao = () => root.querySelector<HTMLElement>('[role="img"]')!;
  const radios = () => [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const teclar = async (alvo: HTMLElement, key: string) => {
    alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await atualizar();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Hospedeiro] }).compileComponents();
    fixture = TestBed.createComponent(Hospedeiro);
    root = fixture.nativeElement;
    await atualizar();
  });

  it('arredonda para meia estrela e escreve o rótulo com vírgula', () => {
    expect(arredondarMeia(4.26)).toBe(4.5);
    expect(arredondarMeia(4.2)).toBe(4);
    expect(arredondarMeia(null)).toBe(0);
    expect(arredondarMeia(7)).toBe(5);
    expect(rotuloEstrelas(4.5)).toBe('4,5 de 5 estrelas');
    expect(rotuloEstrelas(3)).toBe('3 de 5 estrelas');
  });

  it('exibição: aria-label e meia estrela', async () => {
    expect(exibicao().getAttribute('aria-label')).toBe('4,5 de 5 estrelas');
    const estados = [...exibicao().querySelectorAll('.estrela')].map((e) => ['cheia', 'meia', 'vazia'].find((c) => e.classList.contains(c)));
    expect(estados).toEqual(['cheia', 'cheia', 'cheia', 'cheia', 'meia']);

    fixture.componentInstance.media.set(2);
    await atualizar();
    expect(exibicao().getAttribute('aria-label')).toBe('2 de 5 estrelas');
    expect(exibicao().querySelectorAll('.vazia').length).toBe(3);
  });

  it('entrada: grupo de rádio rotulado, com rótulo por nota', () => {
    const grupo = root.querySelector('[role="radiogroup"]')!;
    expect(grupo.getAttribute('aria-labelledby')).toBe('rotulo-nota');
    expect(radios().length).toBe(5);
    const rotulos = radios().map((r) => r.closest('label')!.textContent!.replace(/\s+/g, ' ').replace('star', '').trim());
    expect(rotulos).toEqual(['1 estrela: Ruim', '2 estrelas: Regular', '3 estrelas: Bom', '4 estrelas: Muito bom', '5 estrelas: Excelente']);
  });

  it('entrada: clique e setas do teclado mudam o valor do formulário e o foco', async () => {
    const nota = fixture.componentInstance.nota;
    radios()[2].click();
    await atualizar();
    expect(nota.value).toBe(3);
    expect(radios()[2].checked).toBe(true);

    radios()[2].focus();
    await teclar(radios()[2], 'ArrowRight');
    expect(nota.value).toBe(4);
    expect(document.activeElement).toBe(radios()[3]);

    await teclar(radios()[3], 'ArrowLeft');
    await teclar(radios()[2], 'ArrowDown');
    expect(nota.value).toBe(2);

    await teclar(radios()[1], 'End');
    expect(nota.value).toBe(5);
    await teclar(radios()[4], 'ArrowRight'); // volta para 1
    expect(nota.value).toBe(1);
    await teclar(radios()[0], 'Home');
    expect(nota.value).toBe(1);
    expect(document.activeElement).toBe(radios()[0]);
  });

  it('entrada: valor vindo do formulário (editar) e desabilitado', async () => {
    const nota = fixture.componentInstance.nota;
    nota.setValue(4);
    await atualizar();
    expect(radios()[3].checked).toBe(true);
    nota.disable();
    await atualizar();
    expect(radios().every((r) => r.disabled)).toBe(true);
  });

  it('sem violações de acessibilidade (axe)', async () => {
    expect(await violacoesAxe(root)).toEqual([]);
  });
});
