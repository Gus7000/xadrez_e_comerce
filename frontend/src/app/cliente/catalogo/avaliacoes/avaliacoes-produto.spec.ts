import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { Component, LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TIMEOUT_AXE, violacoesAxe, violacoesAxeEmCadaContraste } from '../../../../testing/axe';
import { Avaliacao, MinhaAvaliacao, ResumoAvaliacoes } from '../../../models/avaliacao.model';
import { AuthService } from '../../../services/auth.service';
import { AvaliacoesProduto } from './avaliacoes-produto';

// O axe é lento na primeira execução de cada worker (vale só para este arquivo).
vi.setConfig({ testTimeout: TIMEOUT_AXE });

registerLocaleData(localePt, 'pt-BR');

const API = 'http://localhost:8080';
const LISTA = `${API}/cliente/jogo-xadrez/7/avaliacoes`;
const RESUMO = `${LISTA}/resumo`;
const MINHA = `${API}/me/avaliacoes/jogo/7`;

@Component({
  imports: [AvaliacoesProduto],
  // Como no detalhe do conjunto: o componente fica dentro da <section> rotulada pelo título "Avaliações".
  template: `<section id="avaliacoes" aria-labelledby="titulo-avaliacoes"><h2 id="titulo-avaliacoes">Avaliações</h2>
    <app-avaliacoes-produto [jogoId]="7" [focarFormulario]="focar()" (resumoMudou)="resumos.push($event)" /></section>`,
})
class Hospedeiro {
  readonly focar = signal(false);
  readonly resumos: ResumoAvaliacoes[] = [];
}

const avaliacao = (over: Partial<Avaliacao> = {}): Avaliacao => ({
  id: 9, nota: 4, comentario: 'Peças pesadas.', autor: 'Ana S.', dataCadastro: '2026-12-01T10:00:00', dataAtualizacao: null, ...over,
});
const resumo = (over: Partial<ResumoAvaliacoes> = {}): ResumoAvaliacoes => ({
  media: 4.5, total: 2, distribuicao: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 }, ...over,
});
const ZERADO = (): ResumoAvaliacoes => ({ media: null, total: 0, distribuicao: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
const pagina = (items: Avaliacao[], over = {}) => ({ items, page: 0, pageSize: 5, totalItems: items.length, totalPages: items.length ? 1 : 0, ...over });

describe('Avaliações do produto', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let http: HttpTestingController;
  let root: HTMLElement;
  const sessao = signal<{ usuario: string; roles: string[] } | null>(null);
  const login = vi.fn();

  async function atualizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Responde à requisição pendente cujo endereço (sem query) é `url`. */
  function responder(url: string, corpo: object | null, opcoes?: { status: number; statusText: string }): TestRequest {
    const req = http.expectOne((r) => r.url === url);
    req.flush(corpo, opcoes);
    return req;
  }

  async function iniciar(opcoes: { cliente?: boolean; minha?: MinhaAvaliacao; lista?: Avaliacao[]; resumo?: ResumoAvaliacoes; focar?: boolean } = {}) {
    sessao.set(opcoes.cliente === false ? null : opcoes.cliente ? { usuario: 'ana', roles: ['CLIENTE'] } : null);
    fixture = TestBed.createComponent(Hospedeiro);
    root = fixture.nativeElement;
    fixture.componentInstance.focar.set(!!opcoes.focar);
    fixture.detectChanges();
    responder(RESUMO, opcoes.resumo ?? resumo());
    responder(LISTA, pagina(opcoes.lista ?? [avaliacao()]));
    if (opcoes.cliente) responder(MINHA, opcoes.minha ?? { podeAvaliar: false, avaliacao: null });
    await atualizar();
  }

  const botao = (texto: string) => [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(texto));
  const radios = () => [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const textarea = () => root.querySelector<HTMLTextAreaElement>('textarea')!;
  const digitar = async (texto: string) => {
    textarea().value = texto;
    textarea().dispatchEvent(new Event('input'));
    await atualizar();
  };
  const recarregamento = (minha: MinhaAvaliacao, lista: Avaliacao[], r = resumo()) => {
    responder(RESUMO, r);
    responder(LISTA, pagina(lista));
    responder(MINHA, minha);
  };

  beforeEach(async () => {
    login.mockReset();
    sessao.set(null);
    await TestBed.configureTestingModule({
      imports: [Hospedeiro],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: AuthService, useValue: { sessao, login } }, { provide: LOCALE_ID, useValue: 'pt-BR' }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mostra resumo (média, total, barras) e a lista; sem login convida a entrar', async () => {
    await iniciar();
    expect(root.querySelector('.numero')!.textContent).toBe('4,5');
    expect(root.querySelector('.media [role="img"]')!.getAttribute('aria-label')).toBe('4,5 de 5 estrelas');
    expect(root.querySelector('.total')!.textContent).toContain('2 avaliações');
    const barras = [...root.querySelectorAll<HTMLElement>('.barras li')];
    expect(barras.map((b) => b.querySelector('.rotulo-barra')!.textContent)).toEqual(['5 estrelas', '4 estrelas', '3 estrelas', '2 estrelas', '1 estrela']);
    expect(barras[0].querySelector<HTMLElement>('.preenchimento')!.style.width).toBe('50%');
    // Texto acessível de cada barra; o visual (rótulo, barra, número) fica escondido do leitor de tela.
    expect(barras.map((b) => b.querySelector('.gb-sr-only')!.textContent)).toEqual([
      '5 estrelas: 1 avaliação', '4 estrelas: 1 avaliação', '3 estrelas: 0 avaliações', '2 estrelas: 0 avaliações', '1 estrela: 0 avaliações',
    ]);
    expect(barras[0].querySelector('.contagem')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.estado-vazio')).toBeNull();
    expect(root.querySelector('.item .autor')!.textContent).toBe('Ana S.');
    expect(root.querySelector('form')).toBeNull();

    botao('Entre para avaliar')!.click();
    expect(login).toHaveBeenCalledWith('/catalogo/7?avaliar=1');
    expect(await violacoesAxe(root)).toEqual([]);
  });

  describe('sem nenhuma avaliação', () => {
    const vazio = () => root.querySelector<HTMLElement>('.estado-vazio')!;

    it('resumo mantém a estrutura, zerado: estrelas vazias, "0 avaliações" e 5 barras em 0, sem média', async () => {
      await iniciar({ resumo: ZERADO(), lista: [] });
      expect(root.querySelector('.numero')).toBeNull(); // nada de "0,0" inventado
      const estrelas = root.querySelector('.media [role="img"]')!;
      expect(estrelas.getAttribute('aria-label')).toBe('Sem avaliações');
      expect(estrelas.querySelectorAll('.cheia, .meia').length).toBe(0);
      expect(root.querySelector('.total')!.textContent).toBe('0 avaliações');
      const barras = [...root.querySelectorAll<HTMLElement>('.barras li')];
      expect(barras.length).toBe(5);
      expect(barras.map((b) => b.querySelector('.contagem')!.textContent)).toEqual(['0', '0', '0', '0', '0']);
      expect(barras.every((b) => b.querySelector<HTMLElement>('.preenchimento')!.style.width === '0%')).toBe(true);
      expect(barras[0].querySelector('.gb-sr-only')!.textContent).toBe('5 estrelas: 0 avaliações');
    });

    it('sem login: estado vazio no lugar da lista, com "Entre para avaliar"', async () => {
      await iniciar({ resumo: ZERADO(), lista: [] });
      expect(vazio().textContent).toContain('Este conjunto ainda não tem avaliações.');
      expect(vazio().closest('section')!.getAttribute('aria-labelledby')).toBe('titulo-avaliacoes');
      expect(root.querySelector('.lista')).toBeNull();
      expect(root.querySelector('mat-select')).toBeNull();

      vazio().querySelector<HTMLButtonElement>('button')!.click();
      expect(login).toHaveBeenCalledWith('/catalogo/7?avaliar=1');
      expect(await violacoesAxe(root)).toEqual([]);
    });

    it('logado sem compra entregue: estado vazio explica quando poderá avaliar', async () => {
      await iniciar({ cliente: true, resumo: ZERADO(), lista: [], minha: { podeAvaliar: false, avaliacao: null } });
      expect(vazio().textContent).toContain('Este conjunto ainda não tem avaliações.');
      expect(vazio().querySelector('.regra')!.textContent).toBe('Só quem recebeu o conjunto pode avaliar. Depois da entrega, avalie por aqui ou pelo seu pedido.');
      expect(root.querySelector('form')).toBeNull();
      expect(botao('Entre para avaliar')).toBeUndefined();
      expect(await violacoesAxe(root)).toEqual([]);
    });

    it('logado com pedido entregue: o formulário "Seja o primeiro a avaliar" no estado vazio', async () => {
      await iniciar({ cliente: true, resumo: ZERADO(), lista: [], minha: { podeAvaliar: true, avaliacao: null } });
      const form = vazio().querySelector('form')!;
      expect(form.querySelector('h3')!.textContent).toBe('Seja o primeiro a avaliar');
      expect(form.getAttribute('aria-labelledby')).toBe('titulo-form-avaliacao');
      expect(await violacoesAxe(root)).toEqual([]);

      radios()[4].click();
      await atualizar();
      botao('Publicar avaliação')!.click();
      http.expectOne(`${API}/me/avaliacoes`).flush(avaliacao({ nota: 5, comentario: null }));
      recarregamento({ podeAvaliar: true, avaliacao: avaliacao({ nota: 5, comentario: null }) }, [avaliacao({ nota: 5, comentario: null })],
        resumo({ media: 5, total: 1, distribuicao: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 } }));
      await atualizar();
      // Com a primeira avaliação, a seção passa para resumo + lista.
      expect(root.querySelector('.estado-vazio')).toBeNull();
      expect(root.querySelectorAll('.itens .item').length).toBe(1);
      expect(root.querySelector('.minha')).not.toBeNull();
    });
  });

  it('layout: duas colunas no desktop e uma só abaixo de 768px', async () => {
    await iniciar();
    // O jsdom não calcula layout: confere as regras do componente no CSSOM.
    const regras = [...document.styleSheets].flatMap((f) => [...f.cssRules]);
    const grade = regras.find((r): r is CSSStyleRule => r instanceof CSSStyleRule && /^\.grade\[/.test(r.selectorText))!;
    expect(grade.style.gridTemplateColumns).toBe('minmax(16rem, 20rem) minmax(0, 1fr)');
    const celular = regras.filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.conditionText.includes('max-width: 767px'))
      .flatMap((m) => [...m.cssRules] as CSSStyleRule[])
      .find((r) => /^\.grade\[/.test(r.selectorText))!;
    expect(celular.style.gridTemplateColumns).toBe('1fr');
    expect(regras.some((r) => r instanceof CSSMediaRule && r.conditionText.includes('1023px') && r.cssText.includes('.grade'))).toBe(false);
  });

  it('logado sem compra entregue: explica a regra e não mostra o formulário', async () => {
    await iniciar({ cliente: true, minha: { podeAvaliar: false, avaliacao: null } });
    expect(root.querySelector('.regra')!.textContent).toContain('Só quem recebeu este produto pode avaliá-lo.');
    expect(root.querySelector('form')).toBeNull();
    expect(botao('Entre para avaliar')).toBeUndefined();
    expect(await violacoesAxe(root)).toEqual([]);
  });

  it('avaliar: exige nota, conta caracteres, envia sem espaços nas pontas e mostra a própria avaliação', async () => {
    await iniciar({ cliente: true, minha: { podeAvaliar: true, avaliacao: null }, lista: [] });
    expect(root.querySelector('form')).not.toBeNull();
    expect(root.querySelector('mat-form-field[appearance="outline"] textarea[matInput]')).not.toBeNull();
    expect(await violacoesAxeEmCadaContraste(root)).toEqual([]);

    // sem nota: não envia e mostra o erro ligado ao grupo de estrelas
    botao('Publicar avaliação')!.click();
    await atualizar();
    http.expectNone(`${API}/me/avaliacoes`);
    expect(root.querySelector('#erro-nota-avaliacao')!.textContent).toContain('Escolha uma nota de 1 a 5 estrelas.');
    expect(root.querySelector('[role="radiogroup"]')!.getAttribute('aria-describedby')).toBe('erro-nota-avaliacao');

    radios()[3].click();
    await digitar('  Bom acabamento.  ');
    expect(root.querySelector('mat-hint')!.textContent).toContain('19/1000');

    botao('Publicar avaliação')!.click();
    const post = http.expectOne(`${API}/me/avaliacoes`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ jogoId: 7, nota: 4, comentario: 'Bom acabamento.' });
    post.flush(avaliacao({ comentario: 'Bom acabamento.' }));

    const novo = resumo({ media: 4, total: 1, distribuicao: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 0 } });
    recarregamento({ podeAvaliar: true, avaliacao: avaliacao({ comentario: 'Bom acabamento.' }) }, [avaliacao({ comentario: 'Bom acabamento.' })], novo);
    await atualizar();

    expect(root.querySelector('form')).toBeNull();
    expect(root.querySelector('.minha')!.textContent).toContain('Bom acabamento.');
    expect(root.textContent).toContain('Avaliação publicada.');
    expect(root.querySelector('.item gb-tag')!.textContent).toContain('Sua avaliação');
    expect(fixture.componentInstance.resumos).toEqual([novo]);
  });

  it('avaliar: erro 422 vai para o campo e 403 mostra a regra', async () => {
    await iniciar({ cliente: true, minha: { podeAvaliar: true, avaliacao: null }, lista: [] });
    radios()[4].click();
    await digitar('Ótimo');

    botao('Publicar avaliação')!.click();
    http.expectOne(`${API}/me/avaliacoes`).flush(
      { status: 422, detail: 'Um ou mais campos não passaram na validação.', errors: [{ field: 'comentario', message: 'O comentário pode ter até 1000 caracteres.' }] },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await atualizar();
    expect(root.querySelector('mat-error')!.textContent).toContain('O comentário pode ter até 1000 caracteres.');

    // O erro da API fica no campo até ele mudar (mesmo padrão do form-perfil).
    botao('Publicar avaliação')!.click();
    http.expectNone(`${API}/me/avaliacoes`);
    await digitar('Ótimo, mais curto');
    expect(root.querySelector('mat-error')).toBeNull();

    botao('Publicar avaliação')!.click();
    http.expectOne(`${API}/me/avaliacoes`).flush(
      { status: 403, detail: 'Só quem recebeu este produto pode avaliá-lo.' },
      { status: 403, statusText: 'Forbidden' },
    );
    await atualizar();
    expect(root.querySelector('gb-aviso[role="alert"]')!.textContent).toContain('Só quem recebeu este produto pode avaliá-lo.');
  });

  it('editar: abre o formulário com a avaliação e envia o PUT', async () => {
    await iniciar({ cliente: true, minha: { podeAvaliar: true, avaliacao: avaliacao() } });
    expect(root.querySelector('.minha')).not.toBeNull();

    botao('Editar')!.click();
    await atualizar();
    expect(radios()[3].checked).toBe(true);
    expect(textarea().value).toBe('Peças pesadas.');
    expect(document.activeElement).toBe(radios()[3]);

    radios()[1].click();
    await digitar('Mudei de ideia.');
    botao('Salvar alterações')!.click();
    const put = http.expectOne(`${API}/me/avaliacoes/9`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ nota: 2, comentario: 'Mudei de ideia.' });
    put.flush(avaliacao({ nota: 2, comentario: 'Mudei de ideia.' }));
    recarregamento({ podeAvaliar: true, avaliacao: avaliacao({ nota: 2, comentario: 'Mudei de ideia.' }) }, [avaliacao({ nota: 2 })]);
    await atualizar();

    expect(root.textContent).toContain('Avaliação atualizada.');
    expect(root.querySelector('.minha')!.textContent).toContain('Mudei de ideia.');
  });

  it('excluir: confirma antes, Esc/Manter devolvem o foco e "Sim, excluir" envia o DELETE', async () => {
    await iniciar({ cliente: true, minha: { podeAvaliar: true, avaliacao: avaliacao() } });

    botao('Excluir')!.click();
    await atualizar();
    const grupo = root.querySelector<HTMLElement>('.gb-confirmacao')!;
    expect(grupo.getAttribute('role')).toBe('group');
    expect(document.activeElement).toBe(grupo);
    expect(await violacoesAxe(root)).toEqual([]);

    grupo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await atualizar();
    expect(root.querySelector('.gb-confirmacao')).toBeNull();
    expect(document.activeElement).toBe(botao('Excluir'));

    botao('Excluir')!.click();
    await atualizar();
    botao('Manter avaliação')!.click();
    await atualizar();
    expect(document.activeElement).toBe(botao('Excluir'));
    http.expectNone(`${API}/me/avaliacoes/9`);

    botao('Excluir')!.click();
    await atualizar();
    botao('Sim, excluir')!.click();
    const del = http.expectOne(`${API}/me/avaliacoes/9`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    recarregamento({ podeAvaliar: true, avaliacao: null }, [], resumo({ media: null, total: 0, distribuicao: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }));
    await atualizar();

    expect(root.textContent).toContain('Avaliação excluída.');
    // Era a única: volta o estado vazio, com o formulário para avaliar de novo.
    expect(root.querySelector('.estado-vazio form h3')!.textContent).toBe('Seja o primeiro a avaliar');
  });

  it('paginação e ordenação pedem a página certa ao servidor', async () => {
    fixture = TestBed.createComponent(Hospedeiro);
    root = fixture.nativeElement;
    fixture.detectChanges();
    responder(RESUMO, resumo({ total: 7 }));
    responder(LISTA, pagina([avaliacao()], { totalItems: 7, totalPages: 2 }));
    await atualizar();
    expect(root.querySelector('.paginas')!.textContent).toContain('Página 1 de 2');
    expect(botao('Anteriores')!.disabled).toBe(true);

    botao('Próximas')!.click();
    const req = http.expectOne((r) => r.url === LISTA);
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('pageSize')).toBe('5');
    expect(req.request.params.get('ordenacao')).toBe('RECENTES');
    req.flush(pagina([avaliacao({ id: 10 })], { page: 1, totalItems: 7, totalPages: 2 }));
    await atualizar();
    expect(root.querySelector('.paginas')!.textContent).toContain('Página 2 de 2');

    expect(root.querySelector('mat-form-field[appearance="outline"] mat-select')).not.toBeNull();
    fixture.debugElement.query((d) => d.componentInstance instanceof AvaliacoesProduto).componentInstance.ordenar('MAIOR_NOTA');
    const ordenada = http.expectOne((r) => r.url === LISTA);
    expect(ordenada.request.params.get('ordenacao')).toBe('MAIOR_NOTA');
    expect(ordenada.request.params.get('page')).toBe('0');
    ordenada.flush(pagina([avaliacao()]));
  });

  it('vindo de "Avaliar" (#avaliar): o foco vai para as estrelas do formulário', async () => {
    await iniciar({ cliente: true, focar: true, minha: { podeAvaliar: true, avaliacao: null }, lista: [] });
    await atualizar();
    expect(document.activeElement).toBe(radios()[0]);
  });

  it('vindo de "Avaliar" sem nenhuma avaliação: o foco espera o resumo e vai para as estrelas do estado vazio', async () => {
    sessao.set({ usuario: 'ana', roles: ['CLIENTE'] });
    fixture = TestBed.createComponent(Hospedeiro);
    root = fixture.nativeElement;
    fixture.componentInstance.focar.set(true);
    fixture.detectChanges();
    // /me responde antes do resumo: o foco não pode ir para um lugar que ainda vai mudar.
    responder(MINHA, { podeAvaliar: true, avaliacao: null });
    await atualizar();
    expect(document.activeElement).toBe(document.body);
    responder(LISTA, pagina([]));
    responder(RESUMO, ZERADO());
    await atualizar();
    await atualizar();
    expect(root.querySelector('.estado-vazio')!.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(radios()[0]);
  });
});
