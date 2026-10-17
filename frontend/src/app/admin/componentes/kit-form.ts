import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { startWith, Observable } from 'rxjs';
import { Fabricante } from '../../models/fabricante.model';
import { Peca } from '../../models/peca';
import { FabricanteService } from '../../services/fabricante.service';
import { KitPecaService } from '../../services/kit-peca.service';
import { PecaService } from '../../services/peca.service';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';

// A mesma peça não pode aparecer duas vezes no kit (use a quantidade).
function semPecaRepetida(control: AbstractControl): ValidationErrors | null {
  const ids = (control.value as { pecaId: number | null }[]).map((i) => i.pecaId).filter((id) => id != null);
  return new Set(ids).size === ids.length ? null : { repetida: true };
}

// Kit de peças com FormArray (mesmo recurso do cadastro de telefones da aula de formulários).
@Component({
  selector: 'app-kit-form',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule],
  template: `
    <form class="gb-card gb-card-pad gb-card-accent formulario" [formGroup]="form" (ngSubmit)="salvar()">
      <h2 class="gb-card-title">{{ id() ? 'Editar kit de peças' : 'Novo kit de peças' }}</h2>
      <div class="gb-form-grid">
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Fabricante</mat-label>
          <mat-select formControlName="fabricanteId">
            @for (f of fabricantes(); track f.id) { <mat-option [value]="f.id">{{ f.nome }}</mat-option> }
          </mat-select>
          @if (form.controls.fabricanteId.hasError('required')) { <mat-error>O fabricante é obrigatório.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Custo de produção</mat-label>
          <span matTextPrefix>R$&nbsp;</span>
          <input matInput type="number" formControlName="custoProducao" min="0.01" step="0.01">
          @if (form.controls.custoProducao.hasError('required')) { <mat-error>O custo é obrigatório.</mat-error> }
          @if (form.controls.custoProducao.hasError('min')) { <mat-error>O custo deve ser maior que zero.</mat-error> }
        </mat-form-field>
      </div>

      <div class="cab-itens">
        <span class="gb-caps">Peças do kit · {{ totalPecas() }} no total</span>
        <button mat-stroked-button type="button" (click)="adicionarItem()"><mat-icon>add</mat-icon> Adicionar peça</button>
      </div>

      <div formArrayName="itens" class="itens">
        @for (item of itens.controls; track item; let i = $index) {
          <div class="item" [formGroupName]="i">
            <mat-form-field appearance="outline" class="peca">
              <mat-label>Peça</mat-label>
              <mat-select formControlName="pecaId">
                @for (p of pecas(); track p.id) { <mat-option [value]="p.id">{{ rotuloPeca(p) }}</mat-option> }
              </mat-select>
              @if (item.get('pecaId')?.hasError('required')) { <mat-error>Selecione a peça.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline" class="qtd">
              <mat-label>Qtd.</mat-label>
              <input matInput type="number" formControlName="quantidade" min="1" step="1">
              @if (item.get('quantidade')?.invalid) { <mat-error>Mínimo 1.</mat-error> }
            </mat-form-field>
            <button mat-icon-button type="button" class="gb-btn-danger" aria-label="Remover peça" (click)="removerItem(i)"><mat-icon>close</mat-icon></button>
          </div>
        }
      </div>
      @if (itens.hasError('required') && itens.touched) { <p class="erro">Adicione ao menos uma peça.</p> }
      @if (itens.hasError('repetida')) { <p class="erro">A mesma peça foi adicionada duas vezes; ajuste a quantidade.</p> }

      <div class="gb-actions-bar">
        <a mat-button routerLink="/admin/componentes/kits">Cancelar</a>
        <button mat-flat-button type="submit"><mat-icon>save</mat-icon> Salvar kit</button>
      </div>
    </form>
  `,
  styles: `
    .formulario { max-width: 880px; }
    .cab-itens { display: flex; align-items: center; justify-content: space-between; margin: 8px 0 12px; }
    .item { display: flex; gap: 12px; align-items: flex-start; }
    .peca { flex: 1; }
    .qtd { width: 110px; }
    .erro { color: var(--gb-danger); font-size: 13px; margin: 0 0 8px; }
  `,
})
export class KitForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(KitPecaService);
  private readonly pecaService = inject(PecaService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly id = input<string>();
  readonly pecas = signal<Peca[]>([]);
  readonly fabricantes = signal<Fabricante[]>([]);

  readonly form = this.fb.group({
    fabricanteId: [null as number | null, Validators.required],
    custoProducao: [null as number | null, [Validators.required, Validators.min(0.01)]],
    itens: this.fb.array([] as ReturnType<KitForm['novoItem']>[], [Validators.required, semPecaRepetida]),
  });

  private readonly valorItens = toSignal(
    this.itens.valueChanges.pipe(startWith(this.itens.value)) as Observable<{ quantidade: number | null }[]>,
    { initialValue: [] as { quantidade: number | null }[] }
  );
  readonly totalPecas = computed(() => this.valorItens().reduce((s, i) => s + (Number(i.quantidade) || 0), 0));

  get itens(): FormArray {
    return this.form.controls.itens as FormArray;
  }

  ngOnInit(): void {
    // /admin/peca é paginado: pedimos uma página grande para preencher o select
    this.pecaService.findAll(0, 200).subscribe({ next: (r) => this.pecas.set(r.items), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar peças.')) });
    this.fabricanteService.findTodos().subscribe({ next: (f) => this.fabricantes.set(f), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar fabricantes.')) });

    const id = this.id();
    if (!id) {
      this.adicionarItem();
      return;
    }
    this.service.findById(id).subscribe({
      next: (k) => {
        this.form.patchValue({ fabricanteId: k.fabricante?.id, custoProducao: k.custoProducao });
        k.itens.forEach((i) => this.itens.push(this.novoItem(i.peca.id, i.quantidade)));
      },
      error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Kit não encontrado.')),
    });
  }

  novoItem(pecaId: number | null = null, quantidade = 1) {
    return this.fb.group({
      pecaId: [pecaId, Validators.required],
      quantidade: [quantidade, [Validators.required, Validators.min(1)]],
    });
  }

  adicionarItem(): void {
    this.itens.push(this.novoItem());
  }

  removerItem(i: number): void {
    this.itens.removeAt(i);
    this.itens.markAsTouched();
  }

  rotuloPeca(p: Peca): string {
    return `${p.tipo} ${p.cor} · ${p.material?.nome} · ${p.alturaCm} cm`;
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto = {
      fabricanteId: Number(v.fabricanteId),
      custoProducao: Number(v.custoProducao),
      itens: (v.itens as { pecaId: number; quantidade: number }[]).map((i) => ({ pecaId: Number(i.pecaId), quantidade: Number(i.quantidade) })),
    };
    const id = this.id();
    (id ? this.service.update(Number(id), dto) : this.service.create(dto) as Observable<unknown>).subscribe({
      next: () => {
        this.aviso('Kit salvo com sucesso.');
        this.router.navigateByUrl('/admin/componentes/kits');
      },
      error: (e: HttpErrorResponse) => {
        aplicarErrosNoForm(this.form, e);
        this.aviso(mensagemErro(e, 'Erro ao salvar o kit.'));
      },
    });
  }

  private aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}
