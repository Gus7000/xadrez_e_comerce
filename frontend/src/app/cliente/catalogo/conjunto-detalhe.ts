import { LowerCasePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { movimentoReduzido } from '../../core/acessibilidade/acessibilidade.service';
import { ResumoAvaliacoes } from '../../models/avaliacao.model';
import { GaleriaCliente, JogoCliente } from '../../models/cliente.model';
import { AuthService } from '../../services/auth.service';
import { CarrinhoService } from '../../services/carrinho.service';
import { CatalogoService } from '../../services/catalogo.service';
import { ListaDesejosService } from '../../services/lista-desejos.service';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, CardProduto, Esqueleto, Estado, Estrelas, JogoCard, Migalhas, Preco, Tag, TituloSecao, avisoEstoque, esgotado, rotuloRelogio } from '../../shared/ui';
import { LeitorVozService } from '../../core/acessibilidade/leitor-voz.service';
import { AvaliacoesProduto } from './avaliacoes/avaliacoes-produto';
import { descricaoFalada } from './descricao-falada';
import { agruparKit, relacionados, totalPorCor } from './ficha';
import { capitalizar } from './filtros';
import { Lightbox } from './lightbox';

type Aba = 'conjunto' | 'tabuleiro' | 'kit-peca' | 'relogio';
const ORIGEM: Record<Aba, GaleriaCliente['origem']> = { conjunto: 'jogo-xadrez', tabuleiro: 'tabuleiro', 'kit-peca': 'kit-peca', relogio: 'relogio' };

/**
 * Página do conjunto: galeria por componente com foto ampliada, ficha do tabuleiro, das peças
 * (por tipo e cor) e do relógio, estoque, "Adicionar ao carrinho" e relacionados.
 */
@Component({
  selector: 'app-conjunto-detalhe',
  imports: [LowerCasePipe, RouterLink, MatIconModule, ImagemUrlPipe, Logo, Aviso, AvaliacoesProduto, Botao, CardProduto, Esqueleto, Estado, Estrelas, Migalhas, Preco, Tag, TituloSecao, Lightbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './conjunto-detalhe.html',
  styleUrl: './conjunto-detalhe.css',
})
export class ConjuntoDetalhe {
  readonly id = input.required<string>();
  /** ?avaliar=1 (volta do login pelo "Entre para avaliar"). */
  readonly avaliar = input<string | undefined>();
  /** #avaliar ("Avaliar" no pedido entregue). */
  private readonly fragmento = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });
  /** Abre a seção de avaliações na hora (sem esperar a rolagem) e leva o foco ao formulário. */
  readonly querAvaliar = computed(() => this.fragmento() === 'avaliar' || !!this.avaliar());
  private readonly tituloAvaliacoes = viewChild('tituloAvaliacoes', { read: ElementRef<HTMLElement> });
  private readonly service = inject(CatalogoService);
  protected readonly auth = inject(AuthService);
  private readonly carrinho = inject(CarrinhoService);
  private readonly listaDesejos = inject(ListaDesejosService);
  protected readonly leitor = inject(LeitorVozService);
  /** A leitura em andamento é o "Ouvir descrição" deste conjunto. */
  readonly ouvindo = computed(() => this.leitor.origem() === `descricao-${this.jogo()?.id}`);

  readonly desejo = signal(false);
  readonly alterandoDesejo = signal(false);
  readonly jogo = signal<JogoCliente | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal<HttpErrorResponse | null>(null);
  readonly adicionado = signal(false);
  readonly abaImagem = signal<Aba>('conjunto');
  /** Foto escolhida na miniatura; null = primeira da aba. */
  readonly fotoEscolhida = signal<string | null>(null);

  readonly relogio = computed(() => { const j = this.jogo(); return j ? rotuloRelogio(j) : ''; });
  readonly noCarrinho = computed(() => { const j = this.jogo(); return j ? this.carrinho.quantidadeDe(j.id) : 0; });
  readonly abas = computed(() => {
    const j = this.jogo();
    const abas: { id: Aba; rotulo: string }[] = [{ id: 'conjunto', rotulo: 'Conjunto' }, { id: 'tabuleiro', rotulo: 'Tabuleiro' }, { id: 'kit-peca', rotulo: 'Peças' }];
    if (j?.relogio) abas.push({ id: 'relogio', rotulo: 'Relógio' });
    return abas;
  });
  readonly rotuloAba = computed(() => this.abas().find((a) => a.id === this.abaImagem())?.rotulo ?? '');
  /** Fotos da aba; no "Conjunto" a principal vem primeiro. Tudo vem da API (GET /imagens/{id}). */
  readonly fotos = computed(() => {
    const j = this.jogo();
    if (!j) return [];
    const daAba = j.galeria.filter((img) => img.origem === ORIGEM[this.abaImagem()]).sort((a, b) => Number(b.principal) - Number(a.principal) || a.ordem - b.ordem);
    if (this.abaImagem() === 'conjunto' && j.imagemPrincipalUrl && !daAba.some((img) => img.url === j.imagemPrincipalUrl)) {
      return [{ id: -1, url: j.imagemPrincipalUrl } as GaleriaCliente, ...daAba];
    }
    return daAba;
  });
  readonly fotoAtiva = computed(() => this.fotoEscolhida() ?? this.fotos()[0]?.url ?? null);
  /** Peças do kit, como a API descreve (nome e quantidade). */
  readonly kit = computed(() => agruparKit(this.jogo()?.kitPeca.itens ?? []));
  readonly porCor = computed(() => totalPorCor(this.kit()));
  readonly totalPecas = computed(() => this.kit().reduce((n, g) => n + g.total, 0));

  readonly estoque = computed(() => avisoEstoque(this.jogo()?.estoqueDisponivel));
  readonly esgotado = computed(() => esgotado(this.jogo()?.estoqueDisponivel));
  /** O carrinho já tem todas as unidades disponíveis. */
  readonly noLimite = computed(() => {
    const e = this.jogo()?.estoqueDisponivel;
    return e != null && e > 0 && this.noCarrinho() >= e;
  });

  private readonly catalogo = signal<JogoCliente[]>([]);
  readonly relacionados = computed(() => { const j = this.jogo(); return j ? relacionados(j, this.catalogo()) : []; });
  readonly favoritos = signal<Set<number>>(new Set());

  readonly lightboxAberto = signal(false);
  readonly indiceLightbox = signal(0);
  readonly urlsFotos = computed(() => this.fotos().map((f) => f.url));
  private readonly botaoAmpliar = viewChild<ElementRef<HTMLButtonElement>>('ampliar');
  private readonly injector = inject(Injector);

  protected readonly capitalizar = capitalizar;

  constructor() {
    // Recarrega quando o :id muda (navegar de um conjunto para outro reaproveita o componente).
    effect(() => { const id = this.id(); untracked(() => this.carregar(id)); });
    this.service.findTodos().subscribe({ next: (todos) => this.catalogo.set(todos), error: () => this.catalogo.set([]) });
  }

  carregar(id: string): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.adicionado.set(false);
    this.abaImagem.set('conjunto');
    this.fotoEscolhida.set(null);
    this.lightboxAberto.set(false);
    this.service.findById(id).subscribe({
      next: (jogo) => { this.jogo.set(jogo); this.carregando.set(false); },
      error: (erro: HttpErrorResponse) => { this.erro.set(erro); this.carregando.set(false); },
    });
    if (this.auth.getToken()) {
      this.listaDesejos.findMinhaLista().subscribe({
        next: (lista) => {
          this.favoritos.set(new Set(lista.jogos.map((jogo) => jogo.id)));
          this.desejo.set(lista.jogos.some((jogo) => String(jogo.id) === id));
        },
      });
    }
  }

  /** A seção de avaliações criou/editou/excluiu: média e total do topo acompanham. */
  atualizarResumo(resumo: ResumoAvaliacoes): void {
    this.jogo.update((j) => (j ? { ...j, mediaAvaliacoes: resumo.media, totalAvaliacoes: resumo.total } : j));
  }

  /** Link "N avaliações" do topo: rola até a seção e põe o foco no título dela. */
  irParaAvaliacoes(evento: Event): void {
    evento.preventDefault();
    const titulo = this.tituloAvaliacoes()?.nativeElement;
    titulo?.scrollIntoView?.({ behavior: movimentoReduzido(titulo.ownerDocument) ? 'auto' : 'smooth', block: 'start' });
    titulo?.focus({ preventScroll: true });
  }

  /** "Ouvir descrição": lê nome, preço, peças, tabuleiro, relógio, estoque e nota; de novo, para. */
  ouvirDescricao(jogo: JogoCliente, bloco: HTMLElement): void {
    if (this.ouvindo()) {
      this.leitor.parar();
      return;
    }
    this.leitor.lerTexto(descricaoFalada(jogo), bloco, `descricao-${jogo.id}`);
  }

  selecionarAba(aba: Aba): void {
    this.abaImagem.set(aba);
    this.fotoEscolhida.set(null);
  }

  /** O carrinho é local: não exige login. O login é pedido só na finalização. */
  adicionar(jogo: JogoCliente): void {
    if (this.esgotado()) return;
    this.carrinho.adicionar(jogo.id, 1, jogo.estoqueDisponivel);
    this.adicionado.set(true);
  }

  abrirLightbox(): void {
    this.indiceLightbox.set(Math.max(0, this.urlsFotos().indexOf(this.fotoAtiva() ?? '')));
    this.lightboxAberto.set(true);
  }

  /** Fecha mostrando a última foto vista e devolve o foco ao botão que abriu. */
  fecharLightbox(): void {
    this.fotoEscolhida.set(this.urlsFotos()[this.indiceLightbox()] ?? null);
    this.lightboxAberto.set(false);
    afterNextRender(() => this.botaoAmpliar()?.nativeElement.focus(), { injector: this.injector });
  }

  simNao(valor: boolean | null | undefined, rotulo: string): string {
    return valor ? rotulo : `Sem ${rotulo.charAt(0).toLowerCase()}${rotulo.slice(1)}`;
  }

  alternarDesejoRelacionado(jogo: JogoCard): void {
    if (!this.auth.getToken()) {
      this.auth.login(`/catalogo/${jogo.id}`);
      return;
    }
    const tem = this.favoritos().has(jogo.id);
    (tem ? this.listaDesejos.remover(jogo.id) : this.listaDesejos.adicionar(jogo.id)).subscribe({
      next: () => this.favoritos.update((atual) => {
        const novo = new Set(atual);
        if (tem) novo.delete(jogo.id); else novo.add(jogo.id);
        return novo;
      }),
    });
  }

  alternarDesejo(jogo: JogoCliente): void {
    if (!this.auth.getToken()) {
      this.auth.login(`/catalogo/${jogo.id}`);
      return;
    }
    this.alterandoDesejo.set(true);
    const operacao = this.desejo() ? this.listaDesejos.remover(jogo.id) : this.listaDesejos.adicionar(jogo.id);
    operacao.subscribe({
      next: () => {
        this.desejo.update((atual) => !atual);
        this.favoritos.update((atual) => { const novo = new Set(atual); if (this.desejo()) novo.add(jogo.id); else novo.delete(jogo.id); return novo; });
        this.alterandoDesejo.set(false);
      },
      error: () => this.alterandoDesejo.set(false),
    });
  }
}
