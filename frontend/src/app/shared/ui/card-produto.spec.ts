import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TIMEOUT_AXE, violacoesAxeEmCadaContraste } from '../../../testing/axe';
import { CardProduto, JogoCard } from './card-produto';

// O axe é lento na primeira execução de cada worker (vale só para este arquivo).
vi.setConfig({ testTimeout: TIMEOUT_AXE });

@Component({
  imports: [CardProduto],
  template: `<gb-card-produto [jogo]="jogo()" />`,
})
class Hospedeiro {
  readonly jogo = signal<JogoCard>({ id: 1, nome: 'Conjunto Staunton', preco: 500, imagemPrincipalUrl: null });
}

describe('gb-card-produto: avaliações', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let root: HTMLElement;

  async function atualizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Hospedeiro], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(Hospedeiro);
    root = fixture.nativeElement;
    await atualizar();
  });

  it('sem avaliações não mostra estrelas nem contagem', async () => {
    expect(root.querySelector('gb-estrelas')).toBeNull();
    fixture.componentInstance.jogo.update((j) => ({ ...j, mediaAvaliacoes: null, totalAvaliacoes: 0 }));
    await atualizar();
    expect(root.querySelector('gb-estrelas')).toBeNull();
    expect(root.querySelector('.avaliacoes')).toBeNull();
  });

  it('com avaliações mostra estrelas e o total "(12)"', async () => {
    fixture.componentInstance.jogo.update((j) => ({ ...j, mediaAvaliacoes: 4.5, totalAvaliacoes: 12 }));
    await atualizar();
    const linha = root.querySelector('.avaliacoes')!;
    expect(linha.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('4,5 de 5 estrelas');
    expect(linha.textContent).toContain('(12)');
    expect(linha.querySelector('.gb-sr-only')!.textContent).toBe('12 avaliações');
    expect(await violacoesAxeEmCadaContraste(root)).toEqual([]);
  });
});
