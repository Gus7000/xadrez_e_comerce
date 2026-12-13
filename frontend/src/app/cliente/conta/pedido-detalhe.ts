import { DatePipe, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, effect, inject, input, numberAttribute, signal, untracked, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { mensagemLoja } from '../../core/erro-loja';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { Pedido } from '../../models/admin.model';
import { PagamentoRequest, PagamentoResponse, TipoPagamento } from '../../models/checkout.model';
import { CarrinhoService } from '../../services/carrinho.service';
import { MePedidoService } from '../../services/me-pedido.service';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, Tag, TituloSecao } from '../../shared/ui';
import type { EstadoNavegacaoPedido } from '../checkout/checkout';
import { FormPagamento } from '../checkout/form-pagamento';
import { ResumoValores } from '../checkout/resumo-valores';
import { podeCancelar, rotuloStatusPedido } from '../pedido-status';
import { AcompanhamentoPedido, pagamentoEmAndamento } from './acompanhamento-pedido';
import { PixCobranca } from './pix-cobranca';


const ROTULO_TIPO: Record<TipoPagamento, string> = {
  PIX: 'Pix', BOLETO: 'Boleto', CARTAO_CREDITO: 'Cartão de crédito', CARTAO_DEBITO: 'Cartão de débito',
};

type Etapa = { rotulo: string; estado: 'feita' | 'atual' | 'pendente' | 'falha' };

/** Mensagem principal para o status do pedido + status do pagamento (ambos vindos da API). */
export function mensagemDoStatus(p: Pick<Pedido, 'status' | 'pagamentoStatus'>): { titulo: string; texto: string; tipo: 'info' | 'sucesso' | 'aviso' | 'erro' } {
  switch (p.status) {
    case 'AGUARDANDO_PAGAMENTO':
      if (p.pagamentoStatus === 'RECUSADO') {
        return { tipo: 'erro', titulo: 'O pagamento foi recusado.',
          texto: 'Nenhum valor foi cobrado. Confira os dados com seu banco ou operadora e tente novamente para concluir a compra.' };
      }
      if (p.pagamentoStatus === 'PENDENTE') {
        return { tipo: 'info', titulo: 'Aguardando a confirmação do pagamento.',
          texto: 'Assim que o pagamento for confirmado, o status muda aqui. Esta página se atualiza sozinha por alguns minutos.' };
      }
      return { tipo: 'aviso', titulo: 'O pagamento ainda não foi registrado.', texto: 'O pedido está reservado, mas nenhum pagamento foi registrado para ele.' };
    case 'PAGO':
      return { tipo: 'sucesso', titulo: 'Pagamento aprovado.', texto: 'Estamos preparando o seu pedido para o envio.' };
    case 'ENVIADO_PARA_ENTREGA':
      return { tipo: 'sucesso', titulo: 'Seu pedido está a caminho.', texto: 'Ele já saiu para entrega no endereço abaixo.' };
    case 'ENTREGUE':
      return { tipo: 'sucesso', titulo: 'Pedido entregue.', texto: 'Bom jogo!' };
    case 'CANCELADO':
      return {
        tipo: 'aviso',
        titulo: 'Pedido cancelado.',
        texto: 'Este pedido não pode mais ser pago. Pedidos sem pagamento são cancelados após 72 horas e os itens voltam ao estoque. Para comprar os itens novamente, crie um novo pedido.',
      };
    case 'ESTORNADO':
      return {
        tipo: 'aviso',
        titulo: 'Algo deu errado com este pedido.',
        texto: 'O pedido foi cancelado e o pagamento estornado. Para comprar os itens novamente, crie um novo pedido.',
      };
    default:
      return { tipo: 'info', titulo: rotuloStatusPedido(p.status), texto: '' };
  }
}

/** Linha do tempo: recebido → pagamento → enviado → entregue (ou recebido → cancelado/estornado). */
export function etapasDoPedido(p: Pick<Pedido, 'status' | 'pagamentoStatus'>): Etapa[] {
  if (p.status === 'CANCELADO' || p.status === 'ESTORNADO') {
    return [{ rotulo: 'Pedido recebido', estado: 'feita' }, { rotulo: p.status === 'CANCELADO' ? 'Cancelado' : 'Estornado', estado: 'falha' }];
  }
  const ordem = ['AGUARDANDO_PAGAMENTO', 'PAGO', 'ENVIADO_PARA_ENTREGA', 'ENTREGUE'];
  const atual = ordem.indexOf(p.status);
  const recusado = p.status === 'AGUARDANDO_PAGAMENTO' && p.pagamentoStatus === 'RECUSADO';
  const pagamento = recusado ? 'Pagamento recusado' : atual >= 1 ? 'Pagamento aprovado' : 'Pagamento';
  const rotulos = ['Pedido recebido', pagamento, 'Enviado', 'Entregue'];
  return rotulos.map((rotulo, i) => ({
    rotulo,
    estado: i === 0 || i <= atual ? 'feita' : i === atual + 1 ? (recusado ? 'falha' : 'atual') : 'pendente',
  }));
}

/** Detalhe do pedido, com acompanhamento do pagamento. Valores exatamente como a API devolve. */
@Component({
  selector: 'app-pedido-detalhe',
  imports: [DatePipe, RouterLink, MatIconModule, ImagemUrlPipe, Logo, Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, Tag, TituloSecao, FormPagamento, ResumoValores, PixCobranca],
  providers: [AcompanhamentoPedido],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pedido-detalhe.html',
  styleUrl: './pedido-detalhe.css',
})
export class PedidoDetalhe {
  private readonly service = inject(MePedidoService);
  private readonly router = inject(Router);
  private readonly carrinho = inject(CarrinhoService);
  protected readonly acompanhamento = inject(AcompanhamentoPedido);

  /** :id da rota (withComponentInputBinding). */
  readonly id = input.required({ transform: numberAttribute });

  /** Recado do checkout (navigation state, nunca a URL). */
  private readonly estadoNavegacao = (inject(Location).getState() ?? {}) as EstadoNavegacaoPedido;
  readonly erroPagamento = signal<string | null>(this.estadoNavegacao.erroPagamento ?? null);
  readonly recemCriado = !!this.estadoNavegacao.recemCriado;

  readonly pagamento = signal<PagamentoResponse | null>(null);
  readonly novaTentativa = signal<PagamentoRequest | null>(null);
  readonly enviandoNovaTentativa = signal(false);
  readonly erroNovaTentativa = signal<string | null>(null);
  readonly confirmando = signal(false);
  readonly cancelando = signal(false);
  readonly retornoCancelar = signal<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);
  readonly confirmandoNovoPedido = signal(false);
  private readonly injector = inject(Injector);
  private readonly confirmacaoNovoPedido = viewChild<ElementRef<HTMLElement>>('confirmacaoNovoPedido');
  private readonly botaoNovoPedido = viewChild('botaoNovoPedido', { read: ElementRef<HTMLElement> });
  readonly copiado = signal<string | null>(null);
  readonly gerandoPix = signal(false);
  readonly erroGerarPix = signal<string | null>(null);
  /** Pix real (Mercado Pago): QR, copia-e-cola e expiração. */
  readonly pixReal = computed(() => {
    const pg = this.pagamento();
    return pg?.tipo === 'PIX' && pg.gateway === 'MERCADOPAGO';
  });

  readonly pedido = this.acompanhamento.pedido;
  readonly mensagem = computed(() => { const p = this.pedido(); return p ? mensagemDoStatus(p) : null; });
  readonly etapas = computed(() => { const p = this.pedido(); return p ? etapasDoPedido(p) : []; });
  readonly emAndamento = computed(() => { const p = this.pedido(); return !!p && pagamentoEmAndamento(p); });
  readonly pagamentoRecusado = computed(() => {
    const p = this.pedido();
    return p?.status === 'AGUARDANDO_PAGAMENTO'
      && p.pagamentoStatus === 'RECUSADO'
      && this.pagamento()?.status !== 'PENDENTE';
  });
  readonly mensagemErro = computed(() => {
    const e = this.acompanhamento.erro();
    if (!e) return null;
    if (e.status === 404) return 'Não encontramos este pedido na sua conta.';
    return mensagemLoja(e, 'Não foi possível carregar o pedido agora.') ?? 'Não foi possível carregar o pedido agora.';
  });

  protected readonly rotulo = rotuloStatusPedido;
  protected readonly podeCancelar = podeCancelar;
  protected readonly rotuloTipo = ROTULO_TIPO;

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.acompanhamento.iniciar(id));
    });
    // Dados do pagamento (chave Pix, linha do boleto, cartão): relidos quando o status dele muda.
    effect(() => {
      const p = this.pedido();
      const status = p?.pagamentoStatus;
      if (!p || !status) return;
      untracked(() => this.service.pagamento(p.id).subscribe({
        next: (pg) => this.definirPagamento(pg),
        error: () => this.pagamento.set(null),
      }));
    });
  }

  cancelar(): void {
    const p = this.pedido();
    if (!p || this.cancelando()) return;
    this.cancelando.set(true);
    this.service.cancelar(p.id).subscribe({
      next: () => {
        this.cancelando.set(false);
        this.confirmando.set(false);
        this.retornoCancelar.set({ tipo: 'sucesso', texto: `Pedido nº ${p.id} cancelado.` });
        this.acompanhamento.atualizar(); // status novo (CANCELADO ou ESTORNADO) vem da API
      },
      error: (e: HttpErrorResponse) => {
        this.cancelando.set(false);
        this.confirmando.set(false);
        this.retornoCancelar.set({ tipo: 'erro', texto: mensagemLoja(e, 'Não foi possível cancelar este pedido agora.') ?? 'Não foi possível cancelar este pedido agora.' });
      },
    });
  }

  tentarNovamente(): void {
    const p = this.pedido();
    const pagamento = this.novaTentativa();
    if (!p || !this.pagamentoRecusado() || !pagamento || this.enviandoNovaTentativa()) return;

    this.enviandoNovaTentativa.set(true);
    this.erroNovaTentativa.set(null);
    this.service.pagar(p.id, pagamento).subscribe({
      next: (resposta) => {
        this.definirPagamento(resposta);
        this.novaTentativa.set(null);
        this.enviandoNovaTentativa.set(false);
        this.acompanhamento.atualizar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviandoNovaTentativa.set(false);
        this.erroNovaTentativa.set(
          mensagemLoja(e, 'Não foi possível registrar a nova tentativa agora.')
            ?? 'Não foi possível registrar a nova tentativa agora.',
        );
      },
    });
  }

  /** Pix vencido: gera outro (o servidor só aceita depois do vencimento). */
  gerarNovoPix(): void {
    const p = this.pedido();
    if (!p || this.gerandoPix()) return;
    this.gerandoPix.set(true);
    this.erroGerarPix.set(null);
    this.service.pagar(p.id, { tipo: 'PIX' }).subscribe({
      next: (resposta) => {
        this.gerandoPix.set(false);
        this.definirPagamento(resposta);
        this.acompanhamento.atualizar();
      },
      error: (e: HttpErrorResponse) => {
        this.gerandoPix.set(false);
        this.erroGerarPix.set(mensagemLoja(e, 'Não foi possível gerar um novo Pix agora.') ?? 'Não foi possível gerar um novo Pix agora.');
      },
    });
  }

  private definirPagamento(pg: PagamentoResponse): void {
    this.pagamento.set(pg);
    // Pix real: o acompanhamento segue consultando até o vencimento do código.
    this.acompanhamento.acompanharAte(pg.tipo === 'PIX' && pg.gateway === 'MERCADOPAGO' && pg.status === 'PENDENTE' ? pg.pixExpiraEm : null);
  }

  iniciarNovoPedido(): void {
    const pedido = this.pedido();
    if (!pedido || (pedido.status !== 'CANCELADO' && pedido.status !== 'ESTORNADO')) return;
    if (this.carrinho.itens().length) {
      this.confirmandoNovoPedido.set(true);
      // O foco vai para a confirmação (o leitor de tela lê a pergunta pelo aria-labelledby).
      afterNextRender(() => this.confirmacaoNovoPedido()?.nativeElement.focus(), { injector: this.injector });
      return;
    }
    this.restaurarCarrinhoDoPedido(pedido);
  }

  /** "Manter carrinho" ou Esc: fecha a confirmação e devolve o foco a "Criar novo pedido". */
  fecharConfirmacaoNovoPedido(): void {
    if (!this.confirmandoNovoPedido()) return;
    this.confirmandoNovoPedido.set(false);
    afterNextRender(() => this.botaoNovoPedido()?.nativeElement.focus(), { injector: this.injector });
  }

  confirmarNovoPedido(): void {
    const pedido = this.pedido();
    if (!pedido || !this.confirmandoNovoPedido()) return;
    this.restaurarCarrinhoDoPedido(pedido);
  }

  private restaurarCarrinhoDoPedido(pedido: Pedido): void {
    this.carrinho.substituir(pedido.items.map(({ jogoId, quantidade }) => ({ jogoId, quantidade })));
    this.confirmandoNovoPedido.set(false);
    void this.router.navigate(['/carrinho']);
  }

  copiar(texto: string, rotulo: string): void {
    void navigator.clipboard?.writeText(texto).then(() => {
      this.copiado.set(rotulo);
      setTimeout(() => this.copiado.set(null), 2500);
    });
  }
}
