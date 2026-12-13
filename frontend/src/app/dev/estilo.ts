import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { CatalogoService } from '../services/catalogo.service';
import { Logo } from '../shared/logo/logo';
import { Aviso, Botao, CardProduto, Chip, Esqueleto, Estado, Faixa, Preco, Revelar, Tag, TituloSecao } from '../shared/ui';

/** Tabuleiro 8×8 em SVG, só para demonstrar máscara/parallax/faixa aqui (não é foto de produto). */
const TABULEIRO = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 10" preserveAspectRatio="xMidYMid slice"><rect width="8" height="10" fill="#322214"/>${Array.from(
    { length: 80 },
    (_, i) => ((i % 8) + Math.floor(i / 8)) % 2 ? `<rect x="${i % 8}" y="${Math.floor(i / 8)}" width="1" height="1" fill="#c9a74d" opacity=".55"/>` : '',
  ).join('')}</svg>`,
)}`;

const CORES = [
  ['--gb-cor-fundo', 'fundo'], ['--gb-cor-fundo-profundo', 'fundo profundo'], ['--gb-cor-superficie', 'superfície'],
  ['--gb-cor-superficie-2', 'superfície 2'], ['--gb-cor-madeira', 'madeira'], ['--gb-cor-texto', 'texto'],
  ['--gb-cor-texto-2', 'texto 2'], ['--gb-cor-texto-3', 'texto 3'], ['--gb-cor-linha', 'linha (decorativa)'],
  ['--gb-cor-linha-forte', 'linha forte'], ['--gb-cor-acento', 'acento latão'], ['--gb-cor-acento-2', 'acento 2'],
  ['--gb-cor-sobre-acento', 'sobre o acento'], ['--gb-cor-erro', 'erro'], ['--gb-cor-sucesso', 'sucesso'], ['--gb-cor-aviso', 'aviso'],
];

/** Vitrine do padrão de design (DESIGN.md). Só em desenvolvimento: rota protegida por devGuard. */
@Component({
  selector: 'app-estilo',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule, MatRadioModule, MatIconModule,
    Logo, Aviso, Botao, CardProduto, Chip, Esqueleto, Estado, Faixa, Preco, Revelar, Tag, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'gb-loja gb-grao' },
  template: `
    <header class="gb-conteudo topo">
      <app-logo class="marca" />
      <gb-titulo-secao rotulo="Só em desenvolvimento · /estilo" nivel="h1" tamanho="display">O padrão da <em>loja</em>.</gb-titulo-secao>
      <p class="gb-lead">Tokens e componentes de <code>frontend/DESIGN.md</code>. Tudo aqui usa só tokens semânticos: o mesmo componente funciona no tema noite e no tema papel.</p>
    </header>

    <section class="gb-conteudo bloco" aria-labelledby="t-cores">
      <gb-titulo-secao id="t-cores" numero="I" rotulo="Cores">Noite e papel</gb-titulo-secao>
      <div class="temas">
        @for (tema of ['noite', 'papel']; track tema) {
          <div class="tema" [class.gb-tema-papel]="tema === 'papel'">
            <p class="gb-rotulo">{{ tema }}</p>
            <ul class="cores">
              @for (c of cores; track c[0]) {
                <li><span class="amostra" [style.background]="'var(' + c[0] + ')'"></span><code>{{ c[0] }}</code><span class="gb-pequeno">{{ c[1] }}</span></li>
              }
            </ul>
          </div>
        }
      </div>
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-tipo">
      <gb-titulo-secao id="t-tipo" numero="II" rotulo="Tipografia">EB Garamond e Hanken Grotesk</gb-titulo-secao>
      <div class="tipos">
        <gb-titulo-secao nivel="h3" tamanho="display" rotulo="display · serifa 400">O silêncio antes do <em>lance</em>.</gb-titulo-secao>
        <gb-titulo-secao nivel="h3" tamanho="h1" rotulo="h1">Conjuntos de xadrez</gb-titulo-secao>
        <gb-titulo-secao nivel="h3" tamanho="h2" rotulo="h2">Peças com presença</gb-titulo-secao>
        <gb-titulo-secao nivel="h3" tamanho="h3" rotulo="h3 · nome de produto">Jogo Clássico Madeira</gb-titulo-secao>
        <blockquote class="citacao">“O xadrez, como o amor e a música, tem o poder de fazer os homens felizes.”<cite class="gb-rotulo">Siegbert Tarrasch</cite></blockquote>
        <p class="gb-lead">Lead 18px: conjuntos completos, com tabuleiro, peças e relógio escolhidos para jogar juntos.</p>
        <p>Corpo 16px, entrelinha 1,6, medida de 62ch. Usado em descrições e textos corridos da loja.</p>
        <p class="gb-pequeno">Pequeno 14px: metadados, legendas e ajuda de campo.</p>
        <p class="gb-rotulo">Rótulo 12px · caixa alta · 0,16em</p>
        <p class="gb-numero numeros">I / III · 01 · 1.280</p>
      </div>
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-esp">
      <gb-titulo-secao id="t-esp" numero="III" rotulo="Espaço">Escala de 4px</gb-titulo-secao>
      <ul class="espacos">
        @for (n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; track n) {
          <li><code>--gb-esp-{{ n }}</code><span [style.width]="'var(--gb-esp-' + n + ')'"></span></li>
        }
      </ul>
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-bot">
      <gb-titulo-secao id="t-bot" numero="IV" rotulo="Botões · gbBotao">Três variantes, dois tamanhos</gb-titulo-secao>
      <p class="gb-pequeno">Passe o mouse para ver o hover; use Tab para ver o foco.
        <button gbBotao variante="texto" tamanho="p" type="button" (click)="carregando.set(!carregando())">Alternar “carregando”</button></p>
      @for (tema of ['noite', 'papel']; track tema) {
        <div class="tema botoes" [class.gb-tema-papel]="tema === 'papel'">
          @for (v of variantes; track v) {
            <div class="linha">
              <span class="gb-rotulo">{{ v }}</span>
              <button gbBotao [variante]="v" type="button">Adicionar <mat-icon class="gb-seta">arrow_forward</mat-icon></button>
              <button gbBotao [variante]="v" tamanho="p" type="button"><mat-icon>favorite_border</mat-icon> Salvar</button>
              <button gbBotao [variante]="v" type="button" disabled>Desabilitado</button>
              <button gbBotao [variante]="v" type="button" [carregando]="carregando()"><mat-icon>check</mat-icon> Confirmar</button>
              <a gbBotao [variante]="v" tamanho="p" href="#t-bot" desabilitado>Link desabilitado</a>
            </div>
          }
          <div class="linha">
            <span class="gb-rotulo">só ícone</span>
            <button gbBotao variante="texto" somenteIcone type="button" aria-label="Buscar"><mat-icon>search</mat-icon></button>
            <button gbBotao variante="secundario" somenteIcone type="button" aria-label="Favoritos"><mat-icon>favorite_border</mat-icon></button>
            <button gbBotao somenteIcone tamanho="p" type="button" aria-label="Fechar"><mat-icon>close</mat-icon></button>
            <button gbBotao variante="texto" somenteIcone type="button" aria-label="Salvando" [carregando]="carregando()"><mat-icon>save</mat-icon></button>
          </div>
        </div>
      }
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-form">
      <gb-titulo-secao id="t-form" numero="V" rotulo="Formulários">Campos, seleção e filtros</gb-titulo-secao>
      <div class="form">
        <mat-form-field appearance="outline">
          <mat-label>CEP</mat-label>
          <input matInput [formControl]="cep" placeholder="00000-000" maxlength="9">
          <mat-hint>Só números ou 00000-000.</mat-hint>
          @if (cep.hasError('pattern')) { <mat-error>Informe um CEP válido.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Material do tabuleiro</mat-label>
          <mat-select [value]="'madeira'">
            <mat-option value="madeira">Madeira</mat-option><mat-option value="marmore">Mármore</mat-option><mat-option value="vidro">Vidro</mat-option>
          </mat-select>
        </mat-form-field>
        <label class="gb-campo-linha"><mat-icon aria-hidden="true">search</mat-icon><span class="gb-sr-only">Buscar conjuntos</span><input type="search" placeholder="Buscar conjuntos"></label>
        <div class="faixa-preco">
          <mat-form-field appearance="outline"><mat-label>Preço mínimo</mat-label><span matTextPrefix>R$&nbsp;</span><input matInput type="number" min="0"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Preço máximo</mat-label><span matTextPrefix>R$&nbsp;</span><input matInput type="number" min="0"></mat-form-field>
        </div>
        <div class="escolhas">
          <mat-checkbox [checked]="true">Com relógio</mat-checkbox>
          <mat-checkbox>Sem relógio</mat-checkbox>
          <mat-radio-group aria-label="Ordenar por" [value]="'nome'">
            <mat-radio-button value="nome">Nome</mat-radio-button><mat-radio-button value="menor">Menor preço</mat-radio-button>
          </mat-radio-group>
        </div>
        <div class="chips">
          @for (m of materiais; track m) {
            <gb-chip [rotulo]="m" [contagem]="1" [selecionado]="filtros().includes(m)" (alternar)="alternarFiltro(m)" />
          }
          <gb-chip rotulo="Indisponível" desabilitado />
        </div>
        <div class="chips">
          @for (m of filtros(); track m) { <gb-chip modo="removivel" [rotulo]="m" (remover)="alternarFiltro(m)" /> }
          @if (filtros().length) { <button gbBotao variante="texto" tamanho="p" type="button" (click)="filtros.set([])">Limpar tudo</button> }
        </div>
        <gb-aviso tipo="erro" titulo="Não foi possível salvar o endereço.">O CEP informado não foi encontrado.</gb-aviso>
        <gb-aviso tipo="sucesso" titulo="Endereço salvo.">Ele já aparece no checkout.</gb-aviso>
        <gb-aviso tipo="aviso" titulo="Atenção">Complete seu cadastro antes de finalizar o pedido.</gb-aviso>
        <div class="gb-tema-papel tema">
          <gb-aviso tipo="erro" titulo="Erro no papel">Mensagem de erro.</gb-aviso>
          <gb-aviso tipo="sucesso" titulo="Sucesso no papel">Mensagem de sucesso.</gb-aviso>
        </div>
      </div>
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-prod">
      <gb-titulo-secao id="t-prod" numero="VI" rotulo="Produto">Card, tags e preço</gb-titulo-secao>
      <p class="gb-pequeno">Cards com dados reais de <code>GET /cliente/jogo-xadrez</code>. Sem foto no backend, o card mostra o peão.</p>
      <div class="grade">
        @for (jogo of jogos(); track jogo.id) {
          <gb-card-produto [jogo]="jogo" [atraso]="$index * 80" [favorito]="favoritos().includes(jogo.id)" (alternarFavorito)="alternarFavorito(jogo.id)" />
        } @empty {
          @for (i of [1, 2, 3]; track i) {
            <div class="esq"><gb-esqueleto proporcao="4 / 5" /><gb-esqueleto largura="40%" /><gb-esqueleto altura="1.5em" largura="70%" /></div>
          }
        }
      </div>
      <div class="linha">
        <gb-tag>Madeira</gb-tag><gb-tag>Relógio digital</gb-tag><gb-tag variante="acento"><mat-icon aria-hidden="true">local_shipping</mat-icon> Enviado</gb-tag>
        <gb-preco [valor]="449.9" /><gb-preco [valor]="899.9" tamanho="g" />
      </div>
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-ico">
      <gb-titulo-secao id="t-ico" numero="VII" rotulo="Ícones · Material Icons">18 · 20 · 24</gb-titulo-secao>
      <div class="linha icones">
        @for (i of icones; track i) {
          <span><mat-icon class="gb-icone-p" aria-hidden="true">{{ i }}</mat-icon><mat-icon class="gb-icone-m" aria-hidden="true">{{ i }}</mat-icon><mat-icon class="gb-icone-g" aria-hidden="true">{{ i }}</mat-icon><code>{{ i }}</code></span>
        }
        <span><app-logo variant="icone" class="peao" /><code>peão (logo)</code></span>
      </div>
    </section>

    <section class="bloco" aria-labelledby="t-mov">
      <div class="gb-conteudo">
        <gb-titulo-secao id="t-mov" numero="VIII" rotulo="Movimento">Revelar, máscara, parallax e faixa</gb-titulo-secao>
        <p class="gb-pequeno">Role devagar. Com “reduzir movimento” ligado no sistema, tudo aparece sem animação.</p>
        <div class="mov">
          <h3 gbRevelar class="demo-titulo">Texto que <em>assenta</em> ao entrar.</h3>
          <figure gbRevelar="mascara" class="demo-foto"><img [src]="tabuleiro" alt="Padrão de tabuleiro (demonstração)"></figure>
          <figure class="demo-foto gb-parallax"><img [src]="tabuleiro" alt="Padrão de tabuleiro com parallax (demonstração)"></figure>
        </div>
      </div>
      <div class="gb-conteudo"><p class="gb-rotulo legenda">Faixa arrastável · fotos editoriais na Etapa 4</p></div>
      <gb-faixa rotulo="Ambientes (demonstração)">
        @for (amb of ambientes; track amb) {
          <figure class="quadro"><img [src]="tabuleiro" alt="" draggable="false"><figcaption class="gb-pequeno">{{ amb }}</figcaption></figure>
        }
      </gb-faixa>
    </section>

    <section class="gb-conteudo bloco" aria-labelledby="t-est">
      <gb-titulo-secao id="t-est" numero="IX" rotulo="Estados">Vazio, erro e carregando</gb-titulo-secao>
      <div class="estados">
        <gb-estado titulo="Nenhum conjunto com esses filtros." texto="Tente remover um filtro ou ampliar a faixa de preço.">
          <button gbBotao variante="secundario" type="button">Limpar filtros</button>
        </gb-estado>
        <gb-estado tipo="erro" icone="cloud_off" titulo="Não foi possível carregar o catálogo." texto="Verifique sua conexão e tente de novo.">
          <button gbBotao type="button">Tentar de novo</button>
        </gb-estado>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; min-height: 100vh; padding-bottom: var(--gb-esp-10); }
    .topo { padding-top: var(--gb-esp-8); display: grid; gap: var(--gb-esp-5); }
    .marca { font-size: 32px; color: var(--gb-cor-acento); justify-self: start; }
    .bloco { padding-top: var(--gb-esp-9); display: grid; gap: var(--gb-esp-5); }
    code { font-size: .8125rem; color: var(--gb-cor-texto-2); }
    .temas { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: var(--gb-calha); }
    .tema { padding: var(--gb-esp-5); border: 1px solid var(--gb-cor-linha); border-radius: var(--gb-raio-2); display: grid; gap: var(--gb-esp-4); }
    .cores { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--gb-esp-2); }
    .cores li { display: grid; grid-template-columns: 40px 1fr auto; gap: var(--gb-esp-3); align-items: center; }
    .amostra { width: 40px; height: 28px; border: 1px solid var(--gb-cor-linha); border-radius: var(--gb-raio-1); }
    .tipos { display: grid; gap: var(--gb-esp-6); }
    .citacao { margin: 0; font: italic 400 var(--gb-fs-citacao) / 1.2 var(--gb-fonte-serifa); max-width: 28ch; display: grid; gap: var(--gb-esp-3); }
    .citacao cite { font-style: normal; color: var(--gb-cor-acento); }
    .numeros { font-size: var(--gb-fs-h3); margin: 0; }
    .espacos { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--gb-esp-2); }
    .espacos li { display: grid; grid-template-columns: 110px 1fr; align-items: center; }
    .espacos span { height: 12px; background: var(--gb-cor-acento); }
    .botoes { gap: var(--gb-esp-5); }
    .linha { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gb-esp-4); }
    .linha > .gb-rotulo { width: 100px; color: var(--gb-cor-texto-2); }
    .form { display: grid; gap: var(--gb-esp-5); max-width: 720px; }
    .faixa-preco { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gb-calha); }
    .escolhas, .chips { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gb-esp-3); }
    .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--gb-esp-7) var(--gb-calha); }
    .esq { display: grid; gap: var(--gb-esp-3); }
    .icones span { display: inline-flex; align-items: center; gap: var(--gb-esp-2); color: var(--gb-cor-texto-2); }
    .peao { font-size: 24px; color: var(--gb-cor-acento); }
    .mov { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--gb-calha); align-items: end; padding-top: var(--gb-esp-8); }
    .demo-titulo { margin: 0; font: 400 var(--gb-fs-h2) / 1.15 var(--gb-fonte-serifa); }
    .demo-titulo em { color: var(--gb-cor-acento); }
    .demo-foto { position: relative; margin: 0; aspect-ratio: 4 / 5; overflow: hidden; border-radius: var(--gb-raio-2); }
    .demo-foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .legenda { color: var(--gb-cor-texto-2); margin: var(--gb-esp-7) 0 0; }
    .quadro { margin: 0; width: min(70vw, 420px); display: grid; gap: var(--gb-esp-2); }
    .quadro img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: var(--gb-raio-2); }
    .estados { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: var(--gb-calha); }
    .estados > * { border: 1px solid var(--gb-cor-linha); border-radius: var(--gb-raio-2); }
    @media (max-width: 767px) { .faixa-preco { grid-template-columns: 1fr; } }
  `,
})
export class Estilo {
  protected readonly cores = CORES;
  protected readonly variantes = ['primario', 'secundario', 'texto'] as const;
  protected readonly materiais = ['Madeira', 'Mármore', 'Vidro'];
  protected readonly icones = ['search', 'favorite_border', 'shopping_bag', 'person_outline', 'arrow_forward', 'close', 'local_shipping', 'check'];
  protected readonly ambientes = ['Clube, fim de tarde', 'Torneio, primeira rodada', 'Casa, depois do jantar', 'Clube, análise', 'Torneio, final'];
  protected readonly tabuleiro = TABULEIRO;

  protected readonly carregando = signal(true);
  protected readonly filtros = signal<string[]>(['Madeira']);
  protected readonly favoritos = signal<number[]>([]);
  protected readonly cep = new FormControl('7700', { nonNullable: true, validators: [Validators.pattern(/^\d{5}-?\d{3}$/)] });

  protected readonly jogos = toSignal(inject(CatalogoService).findTodos().pipe(catchError(() => of([]))), { initialValue: [] });

  constructor() {
    this.cep.markAsTouched();
  }

  protected alternarFiltro(m: string): void {
    this.filtros.update((f) => (f.includes(m) ? f.filter((x) => x !== m) : [...f, m]));
  }

  protected alternarFavorito(id: number): void {
    this.favoritos.update((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  }
}
