import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Pedido, PedidoStatus } from '../../models/admin.model';
import { PedidoService } from '../../services/pedido.service';
import { JogoXadrezService } from '../../services/jogo-xadrez.service';
import { forkJoin, of } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';
import { EstadoVazio } from '../shared/estado-vazio';
import { ORDEM_STATUS, STATUS_PEDIDO } from '../shared/pedido-status';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

type Acao = 'confirmar' | 'recusar' | 'estornar' | 'envio' | 'entrega';

// Kanban de pedidos por status (somente leitura do status: a mudança acontece pelo pagamento simulado).
@Component({
  selector: 'app-pedido-board',
  imports: [CurrencyPipe, DatePipe, ImagemUrlPipe, MatButtonModule, MatButtonToggleModule, MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  templateUrl: './pedido-board.html',
  styleUrl: './pedido-board.css',
})
export class PedidoBoard implements OnInit {
  private readonly service = inject(PedidoService);
  private readonly jogoService = inject(JogoXadrezService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly status = STATUS_PEDIDO;
  readonly pedidos = signal<Pedido[]>([]);
  readonly carregando = signal(true);
  readonly erroStatus = signal<number | null>(null);
  readonly busca = signal('');
  readonly visao = signal<'quadro' | 'lista'>('quadro');
  readonly selecionado = signal<Pedido | null>(null);
  readonly processando = signal(false);
  readonly imagensPrincipais = signal<Map<number, string | null>>(new Map());

  readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const lista = [...this.pedidos()].sort((a, b) => (b.dataCadastro ?? '').localeCompare(a.dataCadastro ?? ''));
    if (!termo) return lista;
    return lista.filter((p) =>
      [`#${p.id}`, p.usuarioEmail, ...p.items.map((i) => i.jogoNome)].join(' ').toLowerCase().includes(termo)
    );
  });

  readonly colunas = computed(() =>
    ORDEM_STATUS.map((s) => {
      const itens = this.filtrados().filter((p) => p.status === s);
      return { status: s, itens, total: itens.reduce((soma, p) => soma + Number(p.valorTotal ?? 0), 0) };
    })
  );

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.findTodos().subscribe({
      next: (lista) => {
        this.pedidos.set(lista);
        this.carregarImagensPrincipais(lista);
        this.erroStatus.set(null);
        this.carregando.set(false);
        const atual = this.selecionado();
        if (atual) this.selecionado.set(lista.find((p) => p.id === atual.id) ?? null);
      },
      error: (e: HttpErrorResponse) => {
        this.erroStatus.set(e.status);
        this.carregando.set(false);
      },
    });
  }

  quantidade(p: Pedido): number {
    return p.items?.reduce((s, i) => s + i.quantidade, 0) ?? 0;
  }

  imagemDoItem(item: Pedido['items'][number]): string | null {
    return item.imagemUrl ?? this.imagensPrincipais().get(item.jogoId) ?? null;
  }

  private carregarImagensPrincipais(pedidos: Pedido[]): void {
    const ids = [...new Set(
      pedidos.flatMap((pedido) =>
        pedido.items
          .filter((item) => !item.imagemUrl)
          .map((item) => item.jogoId)
      )
    )];
    if (!ids.length) return;

    forkJoin(ids.map((id) => this.jogoService.findById(id))).subscribe({
      next: (jogos) => {
        const mapa = new Map(this.imagensPrincipais());
        jogos.forEach((jogo) => mapa.set(jogo.id, jogo.imagemPrincipalUrl ?? null));
        this.imagensPrincipais.set(mapa);
      },
      error: () => {
        const mapa = new Map(this.imagensPrincipais());
        ids.forEach((id) => mapa.set(id, null));
        this.imagensPrincipais.set(mapa);
      },
    });
  }

  pagamentoFoiConcluido(p: Pedido): boolean {
    return p.pagamentoStatus === 'AUTORIZADO';
  }

  pagamentoEstaPendente(p: Pedido): boolean {
    return p.pagamentoStatus === 'PENDENTE';
  }

  // Ações simuladas disponíveis conforme o status atual do pedido.
  acoes(s: PedidoStatus): { acao: Acao; rotulo: string; icone: string }[] {
    if (s === 'AGUARDANDO_PAGAMENTO') {
      return [
        { acao: 'confirmar', rotulo: 'Confirmar pagamento', icone: 'check_circle' },
        { acao: 'recusar', rotulo: 'Recusar pagamento', icone: 'block' },
      ];
    }
    if (s === 'PAGO') {
      return [
        { acao: 'estornar', rotulo: 'Estornar pagamento', icone: 'undo' },
        { acao: 'envio', rotulo: 'Simular envio', icone: 'local_shipping' },
      ];
    }
    if (s === 'ENVIADO_PARA_ENTREGA') {
      return [{ acao: 'entrega', rotulo: 'Simular entrega', icone: 'inventory_2' }];
    }
    return [];
  }

  executar(p: Pedido, acao: Acao, rotulo: string): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: { titulo: rotulo, mensagem: `${rotulo} do pedido #${p.id} (simulação, sem gateway real)?`, confirmar: 'Confirmar' },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.processando.set(true);
        this.service.simularPagamento(p.id, acao).subscribe({
          next: (resposta) => {
            this.processando.set(false);
            // 202 do estorno real: reembolso em processamento no Mercado Pago (texto vem da API).
            const detalhe = (resposta as { detail?: string } | null)?.detail;
            this.snackBar.open(detalhe ?? 'Pedido atualizado.', 'Fechar', { duration: detalhe ? 8000 : 3000, verticalPosition: 'top' });
            this.carregar();
          },
          error: (e: HttpErrorResponse) => {
            this.processando.set(false);
            // Recusa do gateway (ex.: estorno do Mercado Pago) chega como Problem Details legível.
            this.snackBar.open(mensagemErro(e, 'Não foi possível atualizar o pagamento.'), 'Fechar', { duration: 8000, verticalPosition: 'top' });
          },
        });
      });
  }
}
