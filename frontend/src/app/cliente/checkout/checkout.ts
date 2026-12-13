import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { errosDeCampo, mensagemLoja, nomeDoCampo } from '../../core/erro-loja';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { movimentoReduzido } from '../../core/acessibilidade/acessibilidade.service';
import { PagamentoRequest, PedidoRequest } from '../../models/checkout.model';
import { EnderecoResponse } from '../../models/endereco.model';
import { CarrinhoService } from '../../services/carrinho.service';
import { EnderecoService } from '../../services/endereco.service';
import { MePedidoService } from '../../services/me-pedido.service';
import { MeService, MeuPerfil } from '../../services/me.service';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, Esqueleto, Migalhas, Preco, TituloSecao } from '../../shared/ui';
import { FormEndereco } from '../conta/form-endereco';
import { FormPerfil } from '../conta/form-perfil';
import { FormPagamento } from './form-pagamento';
import { PreviaPedido, mesmoCorpo } from './previa-pedido';
import { ResumoValores } from './resumo-valores';

/** "Complete nome, CPF e telefone em Minha conta." (texto fixo da prévia, CONTRATO-CHECKOUT.md). */
export const PENDENCIA_CADASTRO = /^Complete nome, CPF e telefone/i;

/** Mensagem de erro que o checkout passa ao detalhe do pedido (via navigation state, nunca na URL). */
export interface EstadoNavegacaoPedido { erroPagamento?: string; recemCriado?: boolean }

/**
 * Checkout em três passos na mesma página (Entrega, Revisão, Pagamento) com o resumo ao lado.
 * Valores e pendências sempre de POST /me/pedidos/previa (PreviaPedido). O front não soma nada.
 */
@Component({
  selector: 'app-checkout',
  imports: [
    RouterLink, MatIconModule, MatRadioModule, ImagemUrlPipe, Logo, Aviso, Botao, Esqueleto, Migalhas, Preco, TituloSecao,
    FormEndereco, FormPerfil, FormPagamento, ResumoValores,
  ],
  providers: [PreviaPedido],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly pedidos = inject(MePedidoService);
  private readonly enderecosApi = inject(EnderecoService);
  private readonly me = inject(MeService);
  protected readonly carrinho = inject(CarrinhoService);
  protected readonly previa = inject(PreviaPedido);

  // ---------- Entrega ----------
  readonly perfil = signal<MeuPerfil | null>(null);
  readonly enderecos = signal<EnderecoResponse[] | null>(null);
  readonly erroEnderecos = signal(false);
  readonly enderecoId = signal<number | null>(null);
  readonly novoEndereco = signal(false);
  /** Nome, CPF e telefone (o endereço tem o seu próprio passo). */
  readonly perfilIncompleto = computed(() => {
    const p = this.perfil();
    return !!p && (!p.nome?.trim() || !p.cpf?.trim() || !p.telefone?.trim());
  });

  // ---------- Revisão ----------
  readonly cupomDigitado = signal('');
  readonly cupomCodigo = signal<string | null>(null);
  readonly validandoCupom = signal(false);
  readonly erroCupom = signal<string | null>(null);

  // ---------- Pagamento ----------
  /** Corpo do PagamentoDTO, só em memória. */
  readonly pagamento = signal<PagamentoRequest | null>(null);

  // ---------- Finalizar ----------
  readonly enviando = signal(false);
  readonly erroFinal = signal<string | null>(null);

  /** O corpo que vai para a prévia e, depois, para o POST /me/pedidos. */
  readonly corpo = computed<PedidoRequest>(() => ({
    items: this.carrinho.itens().map((i) => ({ jogoId: i.jogoId, quantidade: i.quantidade })),
    enderecoId: this.enderecoId(),
    cupomCodigo: this.cupomCodigo(),
  }));

  /** A prévia na tela corresponde ao corpo atual (nenhuma mudança esperando resposta). */
  readonly previaEmDia = computed(() =>
    !!this.previa.previa() && !this.previa.carregando() && !this.previa.erro() && mesmoCorpo(this.previa.corpoAtual(), this.corpo()));

  readonly pendencias = computed(() => this.previa.previa()?.pendencias ?? []);

  /**
   * Pendências como a tela mostra: o texto da API é mantido, exceto o de cadastro incompleto
   * quando o formulário curto já está nesta página. Aí o aviso aponta para ele, não para Minha conta.
   */
  readonly avisos = computed(() => this.pendencias().map((texto) =>
    this.perfilIncompleto() && PENDENCIA_CADASTRO.test(texto)
      ? { texto: 'Preencha seus dados acima, em Entrega.', irParaDados: true }
      : { texto, irParaDados: false }));

  readonly motivoBloqueio = computed<string | null>(() => {
    if (this.enviando()) return null;
    if (!this.previaEmDia()) return 'Atualizando os valores…';
    if (this.pendencias().length) return 'Resolva os avisos acima para finalizar.';
    if (!this.enderecoId()) return 'Escolha o endereço de entrega.';
    if (!this.pagamento()) return 'Escolha a forma de pagamento.';
    return null;
  });

  readonly podeFinalizar = computed(() => !this.enviando() && this.motivoBloqueio() === null);

  constructor() {
    this.carregarPerfil();
    this.carregarEnderecos();

    // Toda mudança de itens, endereço ou cupom refaz a prévia (com espera e cancelando a anterior).
    effect(() => {
      const corpo = this.corpo();
      if (corpo.items.length) this.previa.solicitar(corpo);
    });

    // Carrinho esvaziado aqui mesmo (removeu o último item): volta para o carrinho.
    effect(() => {
      if (!this.carrinho.itens().length && !this.enviando()) void this.router.navigate(['/carrinho']);
    });

    // Cupom recusado na prévia (ex.: esgotou): tira o cupom e mostra o motivo.
    effect(() => {
      const erro = this.previa.erro();
      const sobreCupom = /cupom/i.test(String(erro?.error?.detail ?? ''));
      if (erro && (erro.status === 400 || erro.status === 404) && sobreCupom && this.cupomCodigo()) {
        this.erroCupom.set(mensagemLoja(erro, 'Este cupom não pode ser usado.'));
        this.cupomCodigo.set(null);
      }
    });
  }

  carregarPerfil(): void {
    this.me.perfil().subscribe({ next: (p) => this.perfil.set(p), error: () => this.perfil.set(null) });
  }

  carregarEnderecos(selecionar?: number): void {
    this.erroEnderecos.set(false);
    this.enderecosApi.findAll().subscribe({
      next: (lista) => {
        this.enderecos.set(lista);
        const escolhido = selecionar ?? this.enderecoId();
        if (escolhido && lista.some((e) => e.id === escolhido)) this.enderecoId.set(escolhido);
        else if (lista.length === 1) this.enderecoId.set(lista[0].id);
        this.novoEndereco.set(false);
      },
      error: () => this.erroEnderecos.set(true),
    });
  }

  aoSalvarEndereco(novo: EnderecoResponse | null): void {
    this.carregarEnderecos(novo?.id);
  }

  /** Leva ao formulário de dados e põe o foco no primeiro campo vazio. */
  irParaDados(): void {
    const bloco = this.host.nativeElement.querySelector<HTMLElement>('#seus-dados');
    if (!bloco) return;
    const reduzir = movimentoReduzido(this.host.nativeElement.ownerDocument);
    bloco.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
    const campos = [...bloco.querySelectorAll<HTMLInputElement>('input')];
    (campos.find((c) => !c.value) ?? campos[0])?.focus({ preventScroll: true });
  }

  aoSalvarPerfil(): void {
    this.perfil.set(this.me.perfilAtual());
    this.previa.solicitar(this.corpo());
  }

  mensagemPrevia(e: HttpErrorResponse): string {
    return mensagemLoja(e, 'Tente de novo em instantes.') ?? 'Tente de novo em instantes.';
  }

  // ---------- Itens ----------
  alterarQuantidade(jogoId: number, quantidade: number, estoque: number | null): void {
    this.carrinho.alterarQuantidade(jogoId, quantidade, estoque);
  }

  // ---------- Cupom ----------
  aplicarCupom(evento?: Event): void {
    evento?.preventDefault();
    const codigo = this.cupomDigitado().trim();
    this.erroCupom.set(null);
    if (!codigo) {
      this.erroCupom.set('Digite o código do cupom.');
      return;
    }
    this.validandoCupom.set(true);
    this.pedidos.validarCupom(codigo, this.corpo().items).subscribe({
      next: (cupom) => {
        this.validandoCupom.set(false);
        this.cupomCodigo.set(cupom.codigo); // refaz a prévia pelo effect
      },
      error: (e: HttpErrorResponse) => {
        this.validandoCupom.set(false);
        const doCampo = errosDeCampo(e).find((x) => nomeDoCampo(x.field) === 'codigo');
        this.erroCupom.set(doCampo?.message ?? mensagemLoja(e, 'Não foi possível validar o cupom agora.'));
      },
    });
  }

  removerCupom(): void {
    this.cupomCodigo.set(null);
    this.cupomDigitado.set('');
    this.erroCupom.set(null);
  }

  // ---------- Finalizar ----------
  /**
   * Cria o pedido (mesmo corpo da prévia) e, com ele criado, paga. O carrinho local só é limpo
   * depois que o pedido existe. Se o pagamento falhar, o pedido não se perde: vai para o detalhe
   * com a mensagem. O botão fica travado do primeiro clique até sair da página.
   */
  finalizar(): void {
    if (!this.podeFinalizar()) return;
    const pagamento = this.pagamento();
    if (!pagamento) return;
    this.enviando.set(true);
    this.erroFinal.set(null);
    const corpo = this.corpo();

    this.pedidos.criar(corpo).subscribe({
      next: (pedido) => {
        this.carrinho.limpar();
        this.pedidos.pagar(pedido.id, pagamento).subscribe({
          next: () => this.irParaPedido(pedido.id, { recemCriado: true }),
          error: (e: HttpErrorResponse) =>
            this.irParaPedido(pedido.id, {
              recemCriado: true,
              erroPagamento: mensagemLoja(e, 'O pedido foi criado, mas não foi possível registrar o pagamento agora.')
                ?? 'O pedido foi criado, mas não foi possível registrar o pagamento agora.',
            }),
        });
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.erroFinal.set(mensagemLoja(e, 'Não foi possível criar o pedido agora. Tente de novo em instantes.'));
        this.previa.solicitar(this.corpo()); // estoque ou cupom podem ter mudado
      },
    });
  }

  private irParaPedido(id: number, estado: EstadoNavegacaoPedido): void {
    this.pagamento.set(null);
    void this.router.navigate(['/conta/pedidos', id], { state: estado, replaceUrl: true });
  }
}
