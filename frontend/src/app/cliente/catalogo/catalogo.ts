import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { movimentoReduzido } from '../../core/acessibilidade/acessibilidade.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { map } from 'rxjs';
import { Intro } from '../intro/intro';
import { JogoCliente } from '../../models/cliente.model';
import { AuthService } from '../../services/auth.service';
import { CatalogoService } from '../../services/catalogo.service';
import { ListaDesejosService } from '../../services/lista-desejos.service';
import { Botao, CardProduto, Chip, Esqueleto, Estado, JogoCard, Revelar, TituloSecao } from '../../shared/ui';
import { aberturaDoRelogio } from '../layout/secoes';
import { Heroi } from '../layout/topo';
import { Aberturas } from './aberturas';
import { FOTO_ABERTURA, srcDe, srcsetDe } from './editorial';
import {
  FACETAS, FILTROS_VAZIOS, Filtros, ROTULO_RELOGIO, capitalizar, Relogio, contarAtivos, faixaDePreco, filtrar, lerFiltros, opcoes, paraParams,
} from './filtros';
import { OndeSeJoga } from './onde-se-joga';
import { PainelFiltros } from './painel-filtros';

/** Quantos cards por vez ("Ver mais"): a API não pagina, então a lista cresce no front. */
export const POR_PAGINA = 12;

interface ChipAtivo { id: string; rotulo: string; remover: Partial<Filtros> }

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/**
 * Catálogo. Todo o estado dos filtros mora na URL (filtros.ts); a lista vem inteira de
 * GET /cliente/jogo-xadrez e é filtrada aqui, sem nenhum cálculo de negócio.
 */
@Component({
  selector: 'app-catalogo',
  imports: [
    A11yModule, RouterLink, MatFormFieldModule, MatIconModule, MatSelectModule, Intro, Heroi,
    Aberturas, OndeSeJoga, PainelFiltros, Botao, CardProduto, Chip, Esqueleto, Estado, Revelar, TituloSecao,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css',
})
export class Catalogo {
  protected readonly fotoAbertura = { ...FOTO_ABERTURA, src: srcDe(FOTO_ABERTURA), srcset: srcsetDe(FOTO_ABERTURA) };
  private readonly service = inject(CatalogoService);
  private readonly listaDesejos = inject(ListaDesejosService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly documento = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly auth = inject(AuthService);

  readonly filtros = toSignal(this.route.queryParamMap.pipe(map(lerFiltros)), { initialValue: FILTROS_VAZIOS });
  private readonly fragmento = toSignal(this.route.fragment, { initialValue: null });

  readonly jogos = signal<JogoCliente[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<HttpErrorResponse | null>(null);
  readonly desejos = signal<Set<number>>(new Set());
  readonly alterandoDesejo = signal<number | null>(null);
  readonly visiveis = signal(POR_PAGINA);
  readonly drawerAberto = signal(false);
  /** Texto digitado na busca (a URL é atualizada com atraso, para não navegar a cada tecla). */
  readonly buscaDigitada = signal<string | null>(null);

  readonly filtrados = computed(() => filtrar(this.jogos(), this.filtros()));
  readonly mostrados = computed(() => this.filtrados().slice(0, this.visiveis()));
  readonly opcoes = computed(() => opcoes(this.jogos(), this.filtros()));
  readonly faixa = computed(() => faixaDePreco(this.jogos()));
  readonly totalAtivos = computed(() => contarAtivos(this.filtros()));
  readonly busca = computed(() => this.buscaDigitada() ?? this.filtros().q);
  /** Casa / Clube / Torneio quando o único filtro de relógio é o de uma abertura. */
  readonly abertura = computed(() => {
    const r = this.filtros().relogio;
    return r.length === 1 ? aberturaDoRelogio(r[0]) : null;
  });
  readonly chips = computed<ChipAtivo[]>(() => {
    const f = this.filtros();
    const chips: ChipAtivo[] = [];
    if (f.q) chips.push({ id: 'q', rotulo: `“${f.q}”`, remover: { q: '' } });
    for (const faceta of FACETAS) {
      for (const valor of f[faceta] as string[]) {
        const rotulo = faceta === 'relogio' ? ROTULO_RELOGIO[valor as Relogio] : capitalizar(valor);
        chips.push({ id: `${faceta}:${valor}`, rotulo, remover: { [faceta]: (f[faceta] as string[]).filter((v) => v !== valor) } });
      }
    }
    if (f.min !== null) chips.push({ id: 'min', rotulo: `A partir de ${brl.format(f.min)}`, remover: { min: null } });
    if (f.max !== null) chips.push({ id: 'max', rotulo: `Até ${brl.format(f.max)}`, remover: { max: null } });
    return chips;
  });

  private readonly botaoFiltrar = viewChild('botaoFiltrar', { read: ElementRef<HTMLButtonElement> });
  private esperaBusca = 0;

  constructor() {
    this.carregar();
    if (this.auth.getToken()) {
      this.listaDesejos.findMinhaLista().subscribe({
        next: (lista) => this.desejos.set(new Set(lista.jogos.map((jogo) => jogo.id))),
      });
    }

    // Filtro mudou: volta para a primeira "página".
    effect(() => {
      this.filtros();
      this.visiveis.set(POR_PAGINA);
    });

    // Link com #colecao (painéis das aberturas): rola até a coleção depois que a lista aparece.
    effect(() => {
      if (this.fragmento() !== 'colecao' || this.carregando()) return;
      afterNextRender(() => this.irParaColecao(), { injector: this.injector });
    });

    // Drawer aberto: o fundo não rola.
    effect(() => this.documento.documentElement.classList.toggle('gb-sem-rolagem', this.drawerAberto()));
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.esperaBusca);
      this.documento.documentElement.classList.remove('gb-sem-rolagem');
    });
  }

  /** Aplica uma mudança de filtro na URL; a tela inteira se recalcula a partir dela. */
  atualizar(mudanca: Partial<Filtros>, substituir = false): void {
    const proximo = { ...this.filtros(), ...mudanca };
    void this.router.navigate([], { relativeTo: this.route, queryParams: paraParams(proximo), replaceUrl: substituir });
  }

  protected digitarBusca(valor: string): void {
    this.buscaDigitada.set(valor);
    clearTimeout(this.esperaBusca);
    this.esperaBusca = window.setTimeout(() => {
      this.atualizar({ q: valor }, true);
      this.buscaDigitada.set(null);
    }, 300);
  }

  limparFiltros(): void {
    clearTimeout(this.esperaBusca);
    this.buscaDigitada.set(null);
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  protected verMais(): void {
    this.visiveis.update((n) => n + POR_PAGINA);
  }

  protected abrirFiltros(): void {
    this.drawerAberto.set(true);
  }

  protected fecharFiltros(): void {
    if (!this.drawerAberto()) return;
    this.drawerAberto.set(false);
    this.botaoFiltrar()?.nativeElement.focus();
  }

  protected irParaColecao(evento?: Event): void {
    evento?.preventDefault();
    const alvo = this.documento.getElementById('colecao');
    if (!alvo) return;
    const reduzir = movimentoReduzido(this.documento);
    alvo.scrollIntoView?.({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
    alvo.focus({ preventScroll: true });
  }

  alternarDesejo(jogo: JogoCard): void {
    // Visitante: favoritos exigem login (volta para o catálogo depois).
    if (!this.auth.getToken()) {
      this.auth.login('/catalogo');
      return;
    }
    const presente = this.desejos().has(jogo.id);
    this.alterandoDesejo.set(jogo.id);
    const operacao = presente ? this.listaDesejos.remover(jogo.id) : this.listaDesejos.adicionar(jogo.id);
    operacao.subscribe({
      next: () => {
        this.desejos.update((atuais) => {
          const atualizado = new Set(atuais);
          if (presente) atualizado.delete(jogo.id);
          else atualizado.add(jogo.id);
          return atualizado;
        });
        this.alterandoDesejo.set(null);
      },
      error: () => this.alterandoDesejo.set(null),
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.service.findTodos().subscribe({
      next: (jogos) => {
        this.jogos.set(jogos);
        this.carregando.set(false);
      },
      error: (erro: HttpErrorResponse) => {
        this.erro.set(erro);
        this.carregando.set(false);
      },
    });
  }
}
