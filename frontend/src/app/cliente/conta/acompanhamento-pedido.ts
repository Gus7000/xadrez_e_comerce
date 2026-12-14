import { HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Pedido } from '../../models/admin.model';
import { MePedidoService } from '../../services/me-pedido.service';

/** Esperas entre consultas (s): dobram até somar uns 2 minutos (2+4+8+16+32+60 = 122 s). */
export const ESPERAS_S = [2, 4, 8, 16, 32, 60];
/** Depois das esperas, enquanto houver um Pix real ainda válido, consulta neste intervalo (s). */
export const ESPERA_PIX_S = 15;

/**
 * Pagamento ainda em andamento: só nesse caso vale consultar de novo. Recusado é final mesmo com o
 * pedido em AGUARDANDO_PAGAMENTO (contrato: "pedido recusado continua AGUARDANDO_PAGAMENTO").
 */
export function pagamentoEmAndamento(p: Pick<Pedido, 'status' | 'pagamentoStatus'>): boolean {
  return p.status === 'AGUARDANDO_PAGAMENTO' && p.pagamentoStatus === 'PENDENTE';
}

/**
 * Acompanha um pedido: GET /me/pedidos/{id} e, enquanto o pagamento estiver em andamento,
 * consulta de novo com esperas crescentes. Para no status final, ao fim das esperas, quando a aba
 * fica oculta (volta a consultar quando ela reaparece) e ao sair da tela.
 * Provido por componente.
 */
@Injectable()
export class AcompanhamentoPedido {
  private readonly service = inject(MePedidoService);
  private readonly documento = inject(DOCUMENT);

  readonly pedido = signal<Pedido | null>(null);
  readonly erro = signal<HttpErrorResponse | null>(null);
  readonly consultando = signal(false);
  /** Há uma próxima consulta agendada. */
  readonly acompanhando = signal(false);
  /** As esperas acabaram e o pagamento continua em andamento. */
  readonly esgotou = signal(false);

  private id: number | null = null;
  /** Até quando continuar consultando (vencimento do Pix real). */
  private limite: number | null = null;
  private tentativa = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private requisicao: Subscription | null = null;

  constructor() {
    const aoMudarVisibilidade = () => {
      if (this.documento.hidden) this.pararTimer();
      else if (this.id !== null && !this.timer && !this.esgotou() && this.emAndamento()) this.consultar();
    };
    this.documento.addEventListener('visibilitychange', aoMudarVisibilidade);
    inject(DestroyRef).onDestroy(() => {
      this.documento.removeEventListener('visibilitychange', aoMudarVisibilidade);
      this.pararTimer();
      this.requisicao?.unsubscribe();
    });
  }

  iniciar(id: number): void {
    this.id = id;
    this.tentativa = 0;
    this.esgotou.set(false);
    this.consultar();
  }

  /** Pix real: depois das esperas iniciais, segue consultando até o vencimento do Pix. */
  acompanharAte(expiraEm: string | null | undefined): void {
    const limite = expiraEm ? Date.parse(expiraEm) : NaN;
    this.limite = Number.isNaN(limite) ? null : limite;
    if (this.esgotou() && this.limite !== null && Date.now() < this.limite) {
      this.esgotou.set(false);
      this.agendar();
    }
  }

  /** Botão "Atualizar": consulta agora e recomeça as esperas. */
  atualizar(): void {
    if (this.id === null) return;
    this.tentativa = 0;
    this.esgotou.set(false);
    this.pararTimer();
    this.consultar();
  }

  private consultar(): void {
    if (this.id === null) return;
    this.requisicao?.unsubscribe();
    this.consultando.set(true);
    this.requisicao = this.service.findById(this.id).subscribe({
      next: (pedido) => {
        this.consultando.set(false);
        this.erro.set(null);
        this.pedido.set(pedido);
        this.agendar();
      },
      error: (e: HttpErrorResponse) => {
        this.consultando.set(false);
        this.erro.set(e);
        // 404/403 não mudam esperando; falha de rede tenta de novo no próximo intervalo.
        if (e.status === 0 || e.status >= 500) this.agendar();
        else this.pararTimer();
      },
    });
  }

  private agendar(): void {
    this.pararTimer();
    if (!this.emAndamento()) return;
    const prolongar = this.limite !== null && Date.now() < this.limite;
    if (this.tentativa >= ESPERAS_S.length && !prolongar) {
      this.esgotou.set(true);
      return;
    }
    if (this.documento.hidden) return; // retoma no visibilitychange
    const espera = (this.tentativa < ESPERAS_S.length ? ESPERAS_S[this.tentativa++] : ESPERA_PIX_S) * 1000;
    this.acompanhando.set(true);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.acompanhando.set(false);
      this.consultar();
    }, espera);
  }

  private emAndamento(): boolean {
    const p = this.pedido();
    return !p || pagamentoEmAndamento(p);
  }

  private pararTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.acompanhando.set(false);
  }
}
