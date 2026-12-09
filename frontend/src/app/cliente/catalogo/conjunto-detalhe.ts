import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { GaleriaCliente, JogoCliente } from '../../models/cliente.model';
import { AuthService } from '../../services/auth.service';
import { CarrinhoService } from '../../services/carrinho.service';
import { CatalogoService } from '../../services/catalogo.service';
import { ListaDesejosService } from '../../services/lista-desejos.service';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, Tag, rotuloRelogio } from '../../shared/ui';

type Aba = 'conjunto' | 'tabuleiro' | 'kit-peca' | 'relogio';
const ORIGEM: Record<Aba, GaleriaCliente['origem']> = { conjunto: 'jogo-xadrez', tabuleiro: 'tabuleiro', 'kit-peca': 'kit-peca', relogio: 'relogio' };

/** Página do conjunto: galeria por componente, ficha técnica e "Adicionar ao carrinho". */
@Component({
  selector: 'app-conjunto-detalhe',
  imports: [RouterLink, MatIconModule, ImagemUrlPipe, Logo, Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, Tag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="gb-conteudo pagina">
      <gb-migalhas [itens]="[{ rotulo: 'Início', link: '/catalogo' }, { rotulo: 'Coleção', link: '/catalogo' }, { rotulo: jogo()?.nome ?? 'Conjunto' }]" />

      @if (carregando()) {
        <div class="conteudo" role="status" aria-label="Carregando conjunto">
          <gb-esqueleto proporcao="4 / 5" />
          <div class="info"><gb-esqueleto largura="30%" /><gb-esqueleto altura="3em" largura="80%" /><gb-esqueleto altura="2em" largura="40%" /><gb-esqueleto altura="6em" /></div>
        </div>
      } @else if (erro()) {
        <gb-estado tipo="erro" icone="search_off" titulo="Conjunto não encontrado." texto="Ele pode ter saído da coleção.">
          <a gbBotao routerLink="/catalogo">Voltar à coleção</a>
        </gb-estado>
      } @else if (jogo(); as jogo) {
        <div class="conteudo">
          <div class="galeria">
            <div class="abas" role="group" aria-label="Fotos por componente">
              @for (aba of abas(); track aba.id) {
                <button gbBotao variante="texto" tamanho="p" type="button" [class.ativa]="abaImagem() === aba.id"
                        [attr.aria-pressed]="abaImagem() === aba.id" (click)="selecionarAba(aba.id)">{{ aba.rotulo }}</button>
              }
            </div>
            <figure class="foto" [style.view-transition-name]="'gb-produto-' + jogo.id">
              @if (fotoAtiva() | imagemUrl; as url) {
                <img [src]="url" [alt]="jogo.nome + ' · ' + rotuloAba()">
              } @else {
                <div class="sem-foto"><app-logo variant="icone" /><span>{{ abaImagem() === 'conjunto' ? 'Foto em breve' : 'Sem fotos deste componente' }}</span></div>
              }
            </figure>
            @if (fotos().length > 1) {
              <div class="miniaturas">
                @for (foto of fotos(); track foto.id) {
                  @if (foto.url | imagemUrl; as url) {
                    <button type="button" class="miniatura" [class.ativa]="fotoAtiva() === foto.url" [attr.aria-pressed]="fotoAtiva() === foto.url"
                            [attr.aria-label]="'Mostrar foto ' + ($index + 1) + ' de ' + fotos().length" (click)="fotoEscolhida.set(foto.url)">
                      <img [src]="url" alt="" loading="lazy">
                    </button>
                  }
                }
              </div>
            }
          </div>

          <article class="info">
            <p class="gb-rotulo">{{ jogo.tabuleiro.material.nome }} · {{ relogio() }}</p>
            <h1>{{ jogo.nome }}</h1>
            <gb-preco [valor]="jogo.preco" tamanho="g" />
            <p class="descricao">{{ jogo.descricao }}</p>

            <div class="acoes">
              <button gbBotao type="button" (click)="adicionar(jogo)"><mat-icon>shopping_bag</mat-icon> Adicionar ao carrinho</button>
              <button gbBotao variante="secundario" somenteIcone type="button" [carregando]="alterandoDesejo()"
                      [attr.aria-label]="desejo() ? 'Remover dos favoritos' : 'Adicionar aos favoritos'" [attr.aria-pressed]="desejo()"
                      (click)="alternarDesejo(jogo)"><mat-icon>{{ desejo() ? 'favorite' : 'favorite_border' }}</mat-icon></button>
            </div>
            @if (adicionado()) {
              <gb-aviso tipo="sucesso" titulo="Adicionado ao carrinho.">
                Você tem {{ noCarrinho() }} {{ noCarrinho() === 1 ? 'unidade' : 'unidades' }} deste conjunto. <a routerLink="/carrinho">Ver carrinho</a>
              </gb-aviso>
            }

            <dl class="ficha">
              <div><dt>Tabuleiro</dt><dd>{{ jogo.tabuleiro.tamanho }} · {{ jogo.tabuleiro.material.nome }} · {{ jogo.tabuleiro.fabricante.nome }}</dd></div>
              <div>
                <dt>Peças</dt>
                <dd>
                  {{ jogo.kitPeca.fabricante.nome }}
                  @if (pecas().length) { <span class="pecas">@for (p of pecas(); track p) { <gb-tag>{{ p }}</gb-tag> }</span> }
                </dd>
              </div>
              <div><dt>Relógio</dt><dd>@if (jogo.relogio; as r) { {{ relogio() }} · {{ r.modelo }} · {{ r.dimensoes }} } @else { Sem relógio }</dd></div>
            </dl>
          </article>
        </div>
      }
    </section>
  `,
  styles: `
    .pagina { display: grid; gap: var(--gb-esp-6); padding-block: var(--gb-esp-6) var(--gb-esp-8); }
    .conteudo { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(320px, .9fr); gap: var(--gb-esp-9); align-items: start; }
    .galeria { display: grid; gap: var(--gb-esp-3); min-width: 0; position: sticky; top: calc(var(--gb-topo) + var(--gb-esp-4)); }
    .abas { display: flex; gap: var(--gb-esp-1); overflow-x: auto; border-bottom: 1px solid var(--gb-cor-linha); }
    .abas [gbBotao] { border-radius: 0; box-shadow: inset 0 -2px 0 transparent; }
    .abas [gbBotao]::after { display: none; }
    .abas [gbBotao].ativa { color: var(--gb-cor-acento); box-shadow: inset 0 -2px 0 var(--gb-cor-acento); }
    .foto { margin: 0; aspect-ratio: 4 / 5; overflow: hidden; border-radius: var(--gb-raio-2); background: var(--gb-cor-superficie); }
    .foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sem-foto { height: 100%; display: grid; place-content: center; justify-items: center; gap: var(--gb-esp-3); color: var(--gb-cor-texto-3); }
    .sem-foto app-logo { font-size: 72px; color: var(--gb-cor-acento); opacity: .5; }
    .miniaturas { display: flex; gap: var(--gb-esp-2); flex-wrap: wrap; }
    .miniatura { width: 72px; aspect-ratio: 4 / 5; padding: 0; border: 1px solid var(--gb-cor-linha); border-radius: var(--gb-raio-1);
      background: none; cursor: pointer; overflow: hidden; opacity: .7; transition: opacity var(--gb-dur-1); }
    .miniatura.ativa { opacity: 1; border-color: var(--gb-cor-acento); }
    .miniatura img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .info { display: grid; gap: var(--gb-esp-4); align-content: start; }
    .info .gb-rotulo { margin: 0; }
    h1 { margin: 0; font: 400 var(--gb-fs-h1) / 1.05 var(--gb-fonte-serifa); }
    .descricao { margin: 0; color: var(--gb-cor-texto-2); line-height: 1.7; max-width: var(--gb-largura-texto); }
    .acoes { display: grid; grid-template-columns: 1fr auto; gap: var(--gb-esp-3); margin-top: var(--gb-esp-2); }
    gb-aviso a { color: inherit; font-weight: 600; }
    .ficha { margin: var(--gb-esp-4) 0 0; border-top: 1px solid var(--gb-cor-linha); }
    .ficha div { display: grid; grid-template-columns: 110px 1fr; gap: var(--gb-esp-3); padding-block: var(--gb-esp-4); border-bottom: 1px solid var(--gb-cor-linha); }
    dt { font: 600 var(--gb-fs-rotulo) / 1.6 var(--gb-fonte-sans); letter-spacing: var(--gb-ls-rotulo); text-transform: uppercase; color: var(--gb-cor-texto-3); }
    dd { margin: 0; }
    .pecas { display: flex; flex-wrap: wrap; gap: var(--gb-esp-1); margin-top: var(--gb-esp-2); }
    @media (max-width: 900px) { .conteudo { grid-template-columns: 1fr; gap: var(--gb-esp-6); } .galeria { position: static; } }
  `,
})
export class ConjuntoDetalhe {
  readonly id = input.required<string>();
  private readonly service = inject(CatalogoService);
  protected readonly auth = inject(AuthService);
  private readonly carrinho = inject(CarrinhoService);
  private readonly listaDesejos = inject(ListaDesejosService);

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
  readonly pecas = computed(() => this.jogo()?.kitPeca.itens.map((i) => `${i.quantidade}× ${i.peca.tipo} ${i.peca.cor}`.trim()) ?? []);

  constructor() {
    // Recarrega quando o :id muda (navegar de um conjunto para outro reaproveita o componente).
    effect(() => this.carregar(this.id()));
  }

  carregar(id: string): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.adicionado.set(false);
    this.abaImagem.set('conjunto');
    this.fotoEscolhida.set(null);
    this.service.findById(id).subscribe({
      next: (jogo) => { this.jogo.set(jogo); this.carregando.set(false); },
      error: (erro: HttpErrorResponse) => { this.erro.set(erro); this.carregando.set(false); },
    });
    if (this.auth.getToken()) {
      this.listaDesejos.findMinhaLista().subscribe({
        next: (lista) => this.desejo.set(lista.jogos.some((jogo) => String(jogo.id) === id)),
      });
    }
  }

  selecionarAba(aba: Aba): void {
    this.abaImagem.set(aba);
    this.fotoEscolhida.set(null);
  }

  /** O carrinho é local: não exige login. O login é pedido só na finalização. */
  adicionar(jogo: JogoCliente): void {
    this.carrinho.adicionar(jogo.id);
    this.adicionado.set(true);
  }

  alternarDesejo(jogo: JogoCliente): void {
    if (!this.auth.getToken()) {
      this.auth.login(`/catalogo/${jogo.id}`);
      return;
    }
    this.alterandoDesejo.set(true);
    const operacao = this.desejo() ? this.listaDesejos.remover(jogo.id) : this.listaDesejos.adicionar(jogo.id);
    operacao.subscribe({
      next: () => { this.desejo.update((atual) => !atual); this.alterandoDesejo.set(false); },
      error: () => this.alterandoDesejo.set(false),
    });
  }
}
