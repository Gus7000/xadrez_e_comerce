import { Component, OnInit, ViewChild, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe, PercentPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin, startWith, switchMap } from 'rxjs';
import { JogoXadrezRequest, KitPeca, Relogio, Tabuleiro } from '../../models/admin.model';
import { JogoXadrezService } from '../../services/jogo-xadrez.service';
import { KitPecaService } from '../../services/kit-peca.service';
import { RelogioService } from '../../services/relogio.service';
import { TabuleiroService } from '../../services/tabuleiro.service';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { EstadoVazio } from '../shared/estado-vazio';
import { GaleriaImagens } from '../shared/galeria-imagens';

// "Montagem de conjunto" do protótipo: escolhe kit + tabuleiro + relógio opcional,
// mostra o custo dos componentes e a margem bruta conforme o preço de venda.
@Component({
  selector: 'app-conjunto-form',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, PercentPipe, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatButtonModule, MatIconModule, EstadoVazio, GaleriaImagens, ImagemUrlPipe],
  templateUrl: './conjunto-form.html',
  styleUrl: './conjunto-form.css',
})
export class ConjuntoForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly jogoService = inject(JogoXadrezService);
  private readonly kitService = inject(KitPecaService);
  private readonly tabuleiroService = inject(TabuleiroService);
  private readonly relogioService = inject(RelogioService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  // Preenchido pela rota conjuntos/edit/:id (withComponentInputBinding)
  readonly id = input<string>();

  readonly kits = signal<KitPeca[]>([]);
  readonly tabuleiros = signal<Tabuleiro[]>([]);
  readonly relogios = signal<Relogio[]>([]);
  readonly erroStatus = signal<number | null>(null);
  readonly salvando = signal(false);
  readonly criadoId = signal<number | null>(null);
  @ViewChild(GaleriaImagens) private galeria?: GaleriaImagens;

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    descricao: ['', [Validators.required, Validators.maxLength(255)]],
    preco: [null as number | null, [Validators.required, Validators.min(0.01)]],
    estoqueDisponivel: [null as number | null, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
    kitPecaId: [null as number | null, Validators.required],
    tabuleiroId: [null as number | null, Validators.required],
    relogioId: [null as number | null],
    semRelogio: [false],
  });

  private readonly valores = toSignal(this.form.valueChanges.pipe(startWith(this.form.value)), { initialValue: this.form.value });

  readonly kit = computed(() => this.kits().find((k) => k.id === this.valores().kitPecaId) ?? null);
  readonly tabuleiro = computed(() => this.tabuleiros().find((t) => t.id === this.valores().tabuleiroId) ?? null);
  readonly relogio = computed(() =>
    this.valores().semRelogio ? null : (this.relogios().find((r) => r.id === this.valores().relogioId) ?? null)
  );
  readonly custoTotal = computed(
    () => Number(this.kit()?.custoProducao ?? 0) + Number(this.tabuleiro()?.custoProducao ?? 0) + Number(this.relogio()?.custoProducao ?? 0)
  );
  readonly margem = computed(() => {
    const preco = Number(this.valores().preco ?? 0);
    return preco > 0 ? (preco - this.custoTotal()) / preco : null;
  });

  ngOnInit(): void {
    this.form.controls.semRelogio.valueChanges.subscribe((sem) => {
      if (sem) {
        this.form.controls.relogioId.setValue(null);
        this.form.controls.relogioId.disable();
      } else {
        this.form.controls.relogioId.enable();
      }
    });

    forkJoin({ kits: this.kitService.findTodos(), tabuleiros: this.tabuleiroService.findTodos(), relogios: this.relogioService.findTodos() })
      .subscribe({
        next: ({ kits, tabuleiros, relogios }) => {
          this.kits.set(kits);
          this.tabuleiros.set(tabuleiros);
          this.relogios.set(relogios);
          this.form.updateValueAndValidity();
          this.carregarConjunto();
        },
        error: (e: HttpErrorResponse) => this.erroStatus.set(e.status),
      });
  }

  private carregarConjunto(): void {
    const id = this.id();
    if (!id) return;
    this.jogoService.findById(id).subscribe({
      next: (j) =>
        this.form.patchValue({
          nome: j.nome,
          descricao: j.descricao,
          preco: j.preco,
          estoqueDisponivel: j.estoqueDisponivel,
          kitPecaId: j.kitPeca?.id ?? null,
          tabuleiroId: j.tabuleiro?.id ?? null,
          relogioId: j.relogio?.id ?? null,
          semRelogio: !j.relogio,
        }),
      error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Conjunto não encontrado.')),
    });
  }

  rotuloKit(k: KitPeca): string {
    const pecas = k.itens?.reduce((s, i) => s + i.quantidade, 0) ?? 0;
    return `Kit #${k.id} · ${k.fabricante?.nome ?? '—'} · ${pecas} peças`;
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.aviso('Verifique os campos destacados.');
      return;
    }
    const v = this.form.getRawValue();
    const dto: JogoXadrezRequest = {
      nome: v.nome!.trim(),
      descricao: v.descricao!.trim(),
      preco: Number(v.preco),
      estoqueDisponivel: Number(v.estoqueDisponivel),
      kitPecaId: Number(v.kitPecaId),
      tabuleiroId: Number(v.tabuleiroId),
      relogioId: v.semRelogio || v.relogioId == null ? null : Number(v.relogioId),
    };
    const id = this.id();
    const donoId = this.criadoId() ?? (id ? Number(id) : null);
    const req = donoId
      ? this.jogoService.update(donoId, dto).pipe(switchMap(() => this.galeria!.commit(donoId)))
      : this.jogoService.create(dto).pipe(switchMap((criado) => {
          this.criadoId.set(criado.id);
          return this.galeria!.commit(criado.id);
        }));
    this.salvando.set(true);
    req.subscribe({
      next: () => {
        this.aviso(id ? 'Conjunto atualizado com sucesso.' : 'Conjunto publicado com sucesso.');
        this.router.navigateByUrl('/admin/conjuntos');
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        aplicarErrosNoForm(this.form, e);
        this.aviso(mensagemErro(e, 'Erro ao salvar o conjunto.'));
      },
    });
  }

  private aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}
