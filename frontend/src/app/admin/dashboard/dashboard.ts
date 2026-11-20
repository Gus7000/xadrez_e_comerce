import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Cupom, JogoXadrez, Pedido } from '../../models/admin.model';
import { CupomService } from '../../services/cupom.service';
import { JogoXadrezService } from '../../services/jogo-xadrez.service';
import { PedidoService } from '../../services/pedido.service';
import { EstadoVazio } from '../shared/estado-vazio';
import { STATUS_FATURADOS, STATUS_PEDIDO } from '../shared/pedido-status';

const ESTOQUE_CRITICO = 5;

// Dashboard calculado a partir das listas reais da API (não há endpoint de métricas no backend).
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe, DatePipe, DecimalPipe, MatIconModule, MatButtonModule, MatTooltipModule, EstadoVazio],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly jogoService = inject(JogoXadrezService);
  private readonly pedidoService = inject(PedidoService);
  private readonly cupomService = inject(CupomService);

  readonly statusPedido = STATUS_PEDIDO;
  readonly limiteCritico = ESTOQUE_CRITICO;

  readonly jogos = signal<JogoXadrez[] | null>(null);
  readonly pedidos = signal<Pedido[] | null>(null);
  readonly cupons = signal<Cupom[] | null>(null);
  readonly erroStatus = signal<number | null>(null);

  readonly faturamento = computed(() =>
    this.pedidos()?.filter((p) => STATUS_FATURADOS.includes(p.status)).reduce((s, p) => s + Number(p.valorTotal ?? 0), 0) ?? null
  );
  readonly aguardando = computed(() => this.pedidos()?.filter((p) => p.status === 'AGUARDANDO_PAGAMENTO').length ?? null);
  readonly unidades = computed(() => this.jogos()?.reduce((s, j) => s + j.estoqueDisponivel, 0) ?? null);
  readonly cuponsAtivos = computed(() => this.cupons()?.filter((c) => c.ativo).length ?? null);

  readonly estoquePorConjunto = computed(() => {
    const lista = [...(this.jogos() ?? [])].sort((a, b) => b.estoqueDisponivel - a.estoqueDisponivel);
    const max = Math.max(1, ...lista.map((j) => j.estoqueDisponivel));
    return lista.map((j) => ({ jogo: j, pct: (j.estoqueDisponivel / max) * 100 }));
  });
  readonly criticos = computed(() => (this.jogos() ?? []).filter((j) => j.estoqueDisponivel <= ESTOQUE_CRITICO));
  readonly ultimosPedidos = computed(() =>
    [...(this.pedidos() ?? [])].sort((a, b) => (b.dataCadastro ?? '').localeCompare(a.dataCadastro ?? '')).slice(0, 6)
  );

  ngOnInit(): void {
    const falhou = (e: HttpErrorResponse) => this.erroStatus.update((atual) => atual ?? e.status);
    this.jogoService.findTodos().subscribe({ next: (d) => this.jogos.set(d), error: falhou });
    this.pedidoService.findTodos().subscribe({ next: (d) => this.pedidos.set(d), error: falhou });
    this.cupomService.findTodos().subscribe({ next: (d) => this.cupons.set(d), error: falhou });
  }
}
