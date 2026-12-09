import {
  ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, input, signal, viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CarrinhoService } from '../../services/carrinho.service';
import { MeService } from '../../services/me.service';
import { Logo } from '../../shared/logo/logo';
import { Avatar, Botao } from '../../shared/ui';
import { MenuMobile } from './menu-mobile';
import { SECOES } from './secoes';
import { TopoService, margemFaixaDoTopo } from './topo';

const ATIVO_EXATO = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;

/**
 * Header da loja (DESIGN.md, seções 9 e 12): transparente enquanto o herói da página está sob
 * ele, sólido com filete de latão depois. Fica no fluxo (sticky) com a altura que a intro reserva.
 */
@Component({
  selector: 'gb-cabecalho',
  imports: [MenuMobile, RouterLink, RouterLinkActive, MatIconModule, Logo, Avatar, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.solido]': '!transparente()', '[class.menu-aberto]': 'menuAberto()' },
  templateUrl: './cabecalho.html',
  styleUrl: './cabecalho.css',
})
export class Cabecalho {
  /** Elemento de 1px no topo do conteúdo; vale quando a página não marca um herói. */
  readonly sentinela = input.required<HTMLElement>();

  protected readonly auth = inject(AuthService);
  protected readonly me = inject(MeService);
  protected readonly carrinho = inject(CarrinhoService);
  private readonly router = inject(Router);
  private readonly topo = inject(TopoService);
  private readonly documento = inject(DOCUMENT);
  private readonly janela = this.documento.defaultView;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly secoes = SECOES;
  protected readonly ativoExato = ATIVO_EXATO;
  protected readonly transparente = signal(true);
  protected readonly menuAberto = signal(false);
  protected readonly buscaAberta = signal(false);
  protected readonly logado = computed(() => !!this.auth.getToken());
  protected readonly unidades = this.carrinho.totalUnidades;
  protected readonly rotuloCarrinho = computed(() => {
    const n = this.unidades();
    return n === 0 ? 'Carrinho, vazio' : `Carrinho, ${n} ${n === 1 ? 'item' : 'itens'}`;
  });
  /** Anúncio para leitor de tela quando o carrinho muda (não na carga da página). */
  protected readonly anuncio = signal('');

  private readonly botaoMenu = viewChild('botaoMenu', { read: ElementRef<HTMLButtonElement> });
  private readonly botaoBusca = viewChild('botaoBusca', { read: ElementRef<HTMLButtonElement> });
  private readonly campoBusca = viewChild<ElementRef<HTMLInputElement>>('campoBusca');

  constructor() {
    const destroy = inject(DestroyRef);

    // Transparência: observa o herói (ou o sentinela) numa faixa logo abaixo do header.
    const alvo = computed(() => this.topo.heroi() ?? this.sentinela());
    const versaoJanela = signal(0);
    afterNextRender(() => {
      let espera = 0;
      const aoRedimensionar = () => {
        clearTimeout(espera);
        espera = window.setTimeout(() => versaoJanela.update((v) => v + 1), 150);
      };
      this.janela?.addEventListener('resize', aoRedimensionar, { passive: true });
      destroy.onDestroy(() => this.janela?.removeEventListener('resize', aoRedimensionar));
    });
    effect((aoLimpar) => {
      versaoJanela();
      const el = alvo();
      if (!this.janela || !('IntersectionObserver' in this.janela)) {
        this.transparente.set(false);
        return;
      }
      const altura = this.host.getBoundingClientRect().height || 76;
      const observador = new IntersectionObserver(
        (entradas) => this.transparente.set(entradas[entradas.length - 1].isIntersecting),
        { rootMargin: margemFaixaDoTopo(altura, this.janela.innerHeight), threshold: 0 },
      );
      observador.observe(el);
      aoLimpar(() => observador.disconnect());
    });

    // Contador do carrinho anunciado só quando muda.
    let anterior: number | null = null;
    effect(() => {
      const n = this.unidades();
      if (anterior !== null && n !== anterior) this.anuncio.set(this.rotuloCarrinho());
      anterior = n;
    });

    // Menu: trava a rolagem do fundo enquanto aberto.
    effect(() => this.documento.documentElement.classList.toggle('gb-sem-rolagem', this.menuAberto()));
    destroy.onDestroy(() => this.documento.documentElement.classList.remove('gb-sem-rolagem'));

    // Navegou: fecha menu e busca.
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.menuAberto.set(false);
      this.buscaAberta.set(false);
    });
  }

  protected entrar(): void {
    this.auth.login('/acesso');
  }

  protected alternarMenu(): void {
    this.menuAberto.update((v) => !v);
  }

  protected fecharMenu(): void {
    if (!this.menuAberto()) return;
    this.menuAberto.set(false);
    this.botaoMenu()?.nativeElement.focus();
  }

  protected alternarBusca(): void {
    this.buscaAberta.update((v) => !v);
    if (this.buscaAberta()) afterNextRender(() => this.campoBusca()?.nativeElement.focus(), { injector: this.injector });
  }

  protected fecharBusca(): void {
    if (!this.buscaAberta()) return;
    this.buscaAberta.set(false);
    this.botaoBusca()?.nativeElement.focus();
  }

  protected buscar(evento: Event, termo: string): void {
    evento.preventDefault();
    const q = termo.trim();
    void this.router.navigate(['/catalogo'], { queryParams: q ? { q } : {} });
  }
}
