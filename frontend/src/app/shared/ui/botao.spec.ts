import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Botao, TamanhoBotao, VarianteBotao } from './botao';

@Component({
  imports: [Botao],
  template: `
    <button gbBotao type="button" [variante]="variante()" [tamanho]="tamanho()" [carregando]="carregando()"
            [disabled]="desabilitado()" (click)="cliques = cliques + 1">Salvar</button>
    <a gbBotao variante="secundario" href="#x" [desabilitado]="linkDesabilitado()" (click)="cliquesLink = cliquesLink + 1">Ver</a>
  `,
})
class Hospedeiro {
  readonly variante = signal<VarianteBotao>('primario');
  readonly tamanho = signal<TamanhoBotao>('m');
  readonly carregando = signal(false);
  readonly desabilitado = signal(false);
  readonly linkDesabilitado = signal(false);
  cliques = 0;
  cliquesLink = 0;
}

describe('Botao (gbBotao)', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let botao: HTMLButtonElement;
  let link: HTMLAnchorElement;

  async function atualizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Hospedeiro] }).compileComponents();
    fixture = TestBed.createComponent(Hospedeiro);
    await atualizar();
    botao = fixture.nativeElement.querySelector('button');
    link = fixture.nativeElement.querySelector('a');
  });

  it('é primário e médio por padrão, sem estado de carregamento', () => {
    expect(botao.classList).toContain('gb-botao');
    expect(botao.classList).toContain('gb-botao-primario');
    expect(botao.classList).not.toContain('gb-botao-p');
    expect(botao.getAttribute('aria-busy')).toBeNull();
    expect(botao.getAttribute('aria-disabled')).toBeNull();
    expect(botao.textContent?.trim()).toBe('Salvar');
  });

  it('aplica a variante e o tamanho pedidos', async () => {
    fixture.componentInstance.variante.set('texto');
    fixture.componentInstance.tamanho.set('p');
    await atualizar();
    expect(botao.classList).toContain('gb-botao-texto');
    expect(botao.classList).not.toContain('gb-botao-primario');
    expect(botao.classList).toContain('gb-botao-p');
    expect(link.classList).toContain('gb-botao-secundario');
  });

  it('carregando: mostra o spinner, anuncia aria-busy e bloqueia o clique sem perder o foco', async () => {
    fixture.componentInstance.carregando.set(true);
    await atualizar();
    expect(botao.getAttribute('aria-busy')).toBe('true');
    expect(botao.getAttribute('aria-disabled')).toBe('true');
    expect(botao.querySelector('.gb-botao-spinner')).not.toBeNull();
    expect(botao.hasAttribute('disabled')).toBe(false); // continua focável
    botao.click();
    expect(fixture.componentInstance.cliques).toBe(0);
  });

  it('respeita o [disabled] nativo do <button>', async () => {
    fixture.componentInstance.desabilitado.set(true);
    await atualizar();
    expect(botao.disabled).toBe(true);
    fixture.componentInstance.desabilitado.set(false);
    await atualizar();
    expect(botao.disabled).toBe(false);
    botao.click();
    expect(fixture.componentInstance.cliques).toBe(1);
  });

  it('<a> desabilitado: aria-disabled, fora do Tab e sem navegar', async () => {
    fixture.componentInstance.linkDesabilitado.set(true);
    await atualizar();
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBe('-1');
    const evento = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.cliquesLink).toBe(0);
  });
});
