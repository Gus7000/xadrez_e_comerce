import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subject, catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { PedidoRequest, Previa } from '../../models/checkout.model';
import { MePedidoService } from '../../services/me-pedido.service';

/** Espera depois da última mudança antes de pedir a prévia de novo. */
export const ESPERA_PREVIA_MS = 400;

/**
 * Prévia do pedido (POST /me/pedidos/previa) para uma tela: a cada mudança de itens, endereço ou
 * cupom, a tela chama `solicitar(corpo)`; depois de ESPERA_PREVIA_MS sem mudanças, a prévia é
 * pedida e a anterior, se ainda estiver em voo, é cancelada (switchMap).
 * Os valores exibidos são exatamente os da resposta: nada é somado no front.
 * Provido por componente (providers: [PreviaPedido]).
 */
@Injectable()
export class PreviaPedido {
  private readonly service = inject(MePedidoService);
  private readonly pedidos = new Subject<PedidoRequest>();

  readonly previa = signal<Previa | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal<HttpErrorResponse | null>(null);
  /** Corpo da prévia que está na tela (para conferir que ela corresponde ao que será enviado). */
  readonly corpoAtual = signal<PedidoRequest | null>(null);

  constructor() {
    const sub = this.pedidos
      .pipe(
        debounceTime(ESPERA_PREVIA_MS),
        switchMap((corpo) =>
          this.service.previa(corpo).pipe(
            map((previa) => ({ corpo, previa, erro: null as HttpErrorResponse | null })),
            catchError((erro: HttpErrorResponse) => of({ corpo, previa: null, erro })),
          )),
      )
      .subscribe(({ corpo, previa, erro }) => {
        this.carregando.set(false);
        this.erro.set(erro);
        this.corpoAtual.set(corpo);
        if (previa) this.previa.set(previa);
      });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  solicitar(corpo: PedidoRequest): void {
    this.carregando.set(true);
    this.pedidos.next(corpo);
  }
}

/** Mesma lista de itens e mesmo endereço/cupom (para saber se a prévia na tela está em dia). */
export function mesmoCorpo(a: PedidoRequest | null, b: PedidoRequest | null): boolean {
  return !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
}
