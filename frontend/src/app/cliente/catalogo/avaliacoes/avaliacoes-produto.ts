import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, booleanAttribute, computed, effect, inject,
  input, output, signal, untracked, viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { errosNoForm, mensagemLoja } from '../../../core/erro-loja';
import { Avaliacao, MinhaAvaliacao, OrdenacaoAvaliacao, ResumoAvaliacoes, TAMANHO_COMENTARIO } from '../../../models/avaliacao.model';
import { AuthService } from '../../../services/auth.service';
import { AvaliacaoService } from '../../../services/avaliacao.service';
import { Aviso, Botao, Esqueleto, Estrelas, Tag } from '../../../shared/ui';

export const PAGE_SIZE_AVALIACOES = 5;

export const ORDENACOES: { valor: OrdenacaoAvaliacao; rotulo: string }[] = [
  { valor: 'RECENTES', rotulo: 'Mais recentes' },
  { valor: 'MAIOR_NOTA', rotulo: 'Maior nota' },
  { valor: 'MENOR_NOTA', rotulo: 'Menor nota' },
];

export const SEM_COMPRA = 'Só quem recebeu este produto pode avaliá-lo.';

/** Mensagem geral do envio. Erros de campo (422) ficam embaixo do próprio campo. */
export function mensagemEnvio(e: HttpErrorResponse, campos: string[]): string | null {
  // 403 e 409 trazem a regra no detail (a mensagem padrão da loja para 403 fala de "área").
  if (e.status === 403) return e.error?.detail ?? SEM_COMPRA;
  if (e.status === 409) return e.error?.detail ?? 'Você já avaliou este produto.';
  return mensagemLoja(e, 'Não foi possível salvar a avaliação agora. Tente de novo.', campos);
}

/**
 * Seção "Avaliações" do detalhe do conjunto (carregada sob demanda com @defer):
 * resumo (média, total, barras por nota), lista paginada com ordenação, formulário para quem
 * recebeu o conjunto, "Editar"/"Excluir" da própria avaliação e os convites/avisos para quem
 * não está logado ou ainda não recebeu o produto.
 */
@Component({
  selector: 'app-avaliacoes-produto',
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, Aviso, Botao, Esqueleto, Estrelas, Tag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './avaliacoes-produto.html',
  styleUrl: './avaliacoes-produto.css',
})
export class AvaliacoesProduto {
  readonly jogoId = input.required<number>();
  /** Veio de "Avaliar" (pedido entregue) ou do login: rola e foca a área de avaliar. */
  readonly focarFormulario = input(false, { transform: booleanAttribute });
  /** Média/total mudaram (criar, editar, excluir): o detalhe atualiza o topo. */
  readonly resumoMudou = output<ResumoAvaliacoes>();

  private readonly service = inject(AvaliacaoService);
  private readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly ordenacoes = ORDENACOES;
  protected readonly tamanhoComentario = TAMANHO_COMENTARIO;
  protected readonly notasDecrescentes = [5, 4, 3, 2, 1];

  // --- estado ---
  readonly resumo = signal<ResumoAvaliacoes | null>(null);
  readonly erroResumo = signal<string | null>(null);
  readonly avaliacoes = signal<Avaliacao[]>([]);
  readonly pagina = signal(0);
  readonly totalPaginas = signal(0);
  readonly ordenacao = signal<OrdenacaoAvaliacao>('RECENTES');
  readonly carregandoLista = signal(true);
  readonly erroLista = signal<string | null>(null);
  readonly minha = signal<MinhaAvaliacao | null>(null);
  readonly carregandoMinha = signal(false);
  readonly erroMinha = signal<string | null>(null);
  readonly editando = signal(false);
  readonly enviando = signal(false);
  readonly erroEnvio = signal<string | null>(null);
  readonly confirmandoExclusao = signal(false);
  readonly excluindo = signal(false);
  readonly retorno = signal<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);

  /** Logado com a role CLIENTE (a única que pode chamar /me). */
  readonly cliente = computed(() => this.auth.sessao()?.roles.includes('CLIENTE') ?? false);
  readonly logado = computed(() => !!this.auth.sessao());
  readonly minhaAvaliacao = computed(() => this.minha()?.avaliacao ?? null);
  /** Resumo carregado e sem nenhuma avaliação: estado vazio no lugar da lista. */
  readonly semAvaliacoes = computed(() => this.resumo()?.total === 0);
  readonly tituloFormulario = computed(() =>
    this.editando() ? 'Editar sua avaliação' : this.semAvaliacoes() ? 'Seja o primeiro a avaliar' : 'Avaliar este conjunto');
  /** Foco pedido ("Avaliar" do pedido ou volta do login) esperando o layout definitivo. */
  private readonly focoPendente = signal(false);
  readonly mostrarFormulario = computed(() => {
    const m = this.minha();
    return !!m && (this.editando() || (m.podeAvaliar && !m.avaliacao));
  });

  readonly form = this.fb.group({
    nota: this.fb.control<number | null>(null, Validators.required),
    comentario: this.fb.control('', Validators.maxLength(TAMANHO_COMENTARIO)),
  });
  readonly tamanhoAtual = signal(0);

  private readonly areaAvaliar = viewChild<ElementRef<HTMLElement>>('areaAvaliar');
  private readonly confirmacaoExclusao = viewChild<ElementRef<HTMLElement>>('confirmacaoExclusao');
  private readonly botaoExcluir = viewChild('botaoExcluir', { read: ElementRef<HTMLElement> });
  private readonly botaoEditar = viewChild('botaoEditar', { read: ElementRef<HTMLElement> });
  private readonly campoNota = viewChild('campoNota', { read: ElementRef<HTMLElement> });
  private readonly tituloLista = viewChild<ElementRef<HTMLElement>>('tituloLista');

  constructor() {
    this.form.controls.comentario.valueChanges.subscribe((v) => this.tamanhoAtual.set(v.length));
    effect(() => {
      const id = this.jogoId();
      const cliente = this.cliente();
      untracked(() => {
        this.carregarResumo(id);
        this.carregarLista(id, 0);
        this.focoPendente.set(this.focarFormulario());
        if (cliente) this.carregarMinha(id);
      });
    });
    // A área de avaliar muda de lugar quando o resumo chega (lista ou estado vazio):
    // o foco espera o resumo e, para o cliente, a resposta de /me/avaliacoes.
    effect(() => {
      const pronto = this.resumo() !== null || this.erroResumo() !== null;
      if (!this.focoPendente() || !pronto || (this.cliente() && this.carregandoMinha())) return;
      untracked(() => {
        this.focoPendente.set(false);
        this.focar(() => (this.mostrarFormulario() ? this.campoNota() : this.areaAvaliar()));
      });
    });
  }

  // --- carregamento ---

  private carregarResumo(id: number, avisar = false): void {
    this.erroResumo.set(null);
    this.service.resumo(id).subscribe({
      next: (r) => {
        this.resumo.set(r);
        if (avisar) this.resumoMudou.emit(r);
      },
      error: (e: HttpErrorResponse) => this.erroResumo.set(mensagemLoja(e, 'Não foi possível carregar as avaliações agora.')),
    });
  }

  private carregarLista(id: number, pagina: number): void {
    this.carregandoLista.set(true);
    this.erroLista.set(null);
    this.service.listar(id, pagina, PAGE_SIZE_AVALIACOES, this.ordenacao()).subscribe({
      next: (r) => {
        this.avaliacoes.set(r.items);
        this.pagina.set(r.page);
        this.totalPaginas.set(r.totalPages);
        this.carregandoLista.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.carregandoLista.set(false);
        this.erroLista.set(mensagemLoja(e, 'Não foi possível carregar as avaliações agora.'));
      },
    });
  }

  private carregarMinha(id: number): void {
    this.carregandoMinha.set(true);
    this.erroMinha.set(null);
    this.service.minha(id).subscribe({
      next: (m) => {
        this.minha.set(m);
        this.carregandoMinha.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.carregandoMinha.set(false);
        this.erroMinha.set(mensagemLoja(e, 'Não foi possível verificar se você pode avaliar este produto.'));
      },
    });
  }

  /** Recarrega tudo depois de criar, editar ou excluir (o topo do detalhe recebe o resumo novo). */
  private recarregar(primeiraPagina: boolean): void {
    const id = this.jogoId();
    this.carregarResumo(id, true);
    this.carregarLista(id, primeiraPagina ? 0 : this.pagina());
    this.carregarMinha(id);
  }

  // --- lista ---

  ordenar(ordenacao: OrdenacaoAvaliacao): void {
    this.ordenacao.set(ordenacao);
    this.carregarLista(this.jogoId(), 0);
  }

  irParaPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginas()) return;
    this.carregarLista(this.jogoId(), pagina);
    this.focar(() => this.tituloLista());
  }

  /** Texto acessível de cada barra: "5 estrelas: 8 avaliações". */
  rotuloBarra(nota: number): string {
    const qtd = this.resumo()?.distribuicao[nota] ?? 0;
    return `${nota} ${nota === 1 ? 'estrela' : 'estrelas'}: ${qtd} ${qtd === 1 ? 'avaliação' : 'avaliações'}`;
  }

  percentual(nota: number): number {
    const r = this.resumo();
    return r && r.total ? Math.round(((r.distribuicao[nota] ?? 0) / r.total) * 100) : 0;
  }

  // --- avaliar / editar ---

  entrar(): void {
    this.auth.login(`/catalogo/${this.jogoId()}?avaliar=1`);
  }

  editar(): void {
    const a = this.minhaAvaliacao();
    if (!a) return;
    this.form.reset({ nota: a.nota, comentario: a.comentario ?? '' });
    this.erroEnvio.set(null);
    this.retorno.set(null);
    this.editando.set(true);
    this.focar(() => this.campoNota());
  }

  cancelarEdicao(): void {
    this.editando.set(false);
    this.erroEnvio.set(null);
    this.focar(() => this.botaoEditar());
  }

  enviar(): void {
    if (this.enviando()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focar(() => (this.form.controls.nota.invalid ? this.campoNota() : null));
      return;
    }
    const { nota, comentario } = this.form.getRawValue();
    const dto = { nota: nota!, comentario: comentario.trim() || null };
    const existente = this.editando() ? this.minhaAvaliacao() : null;
    const operacao = existente
      ? this.service.atualizar(existente.id, dto)
      : this.service.criar({ jogoId: this.jogoId(), ...dto });

    this.enviando.set(true);
    this.erroEnvio.set(null);
    this.retorno.set(null);
    operacao.subscribe({
      next: () => {
        this.enviando.set(false);
        this.editando.set(false);
        this.form.reset({ nota: null, comentario: '' });
        this.retorno.set({ tipo: 'sucesso', texto: existente ? 'Avaliação atualizada.' : 'Avaliação publicada. Obrigado por contar como foi.' });
        this.recarregar(!existente);
        this.focar(() => this.areaAvaliar());
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        const campos = errosNoForm(this.form, e);
        this.erroEnvio.set(mensagemEnvio(e, campos));
        // 409 (já existe) ou 404 (foi removida): o estado real vem da API.
        if (e.status === 409 || e.status === 404) {
          this.editando.set(false);
          this.carregarMinha(this.jogoId());
        }
      },
    });
  }

  // --- excluir (confirmação no mesmo padrão do detalhe do pedido) ---

  pedirExclusao(): void {
    this.retorno.set(null);
    this.confirmandoExclusao.set(true);
    this.focar(() => this.confirmacaoExclusao());
  }

  manterAvaliacao(): void {
    if (!this.confirmandoExclusao() || this.excluindo()) return;
    this.confirmandoExclusao.set(false);
    this.focar(() => this.botaoExcluir());
  }

  excluir(): void {
    const a = this.minhaAvaliacao();
    if (!a || this.excluindo()) return;
    this.excluindo.set(true);
    this.service.excluir(a.id).subscribe({
      next: () => {
        this.excluindo.set(false);
        this.confirmandoExclusao.set(false);
        this.retorno.set({ tipo: 'sucesso', texto: 'Avaliação excluída.' });
        this.recarregar(true);
        this.focar(() => this.areaAvaliar());
      },
      error: (e: HttpErrorResponse) => {
        this.excluindo.set(false);
        this.confirmandoExclusao.set(false);
        this.retorno.set({ tipo: 'erro', texto: mensagemLoja(e, 'Não foi possível excluir a avaliação agora.') ?? 'Não foi possível excluir a avaliação agora.' });
        this.carregarMinha(this.jogoId());
      },
    });
  }

  private focar(alvo: () => ElementRef<HTMLElement> | null | undefined): void {
    afterNextRender(() => {
      const el = alvo()?.nativeElement;
      if (!el) return;
      // A estrela marcada (ou a primeira) recebe o foco; nos outros casos, o próprio elemento.
      const radio = el.querySelector<HTMLInputElement>('input[type="radio"]:checked') ?? el.querySelector<HTMLInputElement>('input[type="radio"]');
      (radio ?? el).focus();
      el.scrollIntoView?.({ block: 'center' });
    }, { injector: this.injector });
  }
}
