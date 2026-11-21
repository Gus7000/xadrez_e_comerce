import { switchMap } from 'rxjs';
import { Component, OnInit, ViewChild, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Fabricante } from '../../models/fabricante.model';
import { Material } from '../../models/material.model';
import { FabricanteService } from '../../services/fabricante.service';
import { MaterialService } from '../../services/material.service';
import { TabuleiroService } from '../../services/tabuleiro.service';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';
import { GaleriaImagens } from '../shared/galeria-imagens';

@Component({
  selector: 'app-tabuleiro-form',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, GaleriaImagens],
  template: `
    <form class="gb-card gb-card-pad gb-card-accent formulario" [formGroup]="form" (ngSubmit)="salvar()">
      <h2 class="gb-card-title">{{ id() ? 'Editar tabuleiro' : 'Novo tabuleiro' }}</h2>
      <div class="gb-form-grid">
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Tamanho</mat-label>
          <input matInput formControlName="tamanho" placeholder="Ex.: 50x50 cm" maxlength="50">
          @if (form.controls.tamanho.hasError('required')) { <mat-error>O tamanho é obrigatório.</mat-error> }
          @if (form.controls.tamanho.hasError('minlength')) { <mat-error>Use entre 2 e 50 caracteres.</mat-error> }
          @if (form.controls.tamanho.hasError('apiError')) { <mat-error>{{ form.controls.tamanho.getError('apiError') }}</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Custo de produção</mat-label>
          <span matTextPrefix>R$&nbsp;</span>
          <input matInput type="number" formControlName="custoProducao" min="0.01" step="0.01">
          @if (form.controls.custoProducao.hasError('required')) { <mat-error>O custo é obrigatório.</mat-error> }
          @if (form.controls.custoProducao.hasError('min')) { <mat-error>O custo deve ser maior que zero.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Material</mat-label>
          <mat-select formControlName="materialId">
            @for (m of materiais(); track m.id) { <mat-option [value]="m.id">{{ m.nome }}</mat-option> }
          </mat-select>
          @if (form.controls.materialId.hasError('required')) { <mat-error>O material é obrigatório.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Fabricante</mat-label>
          <mat-select formControlName="fabricanteId">
            @for (f of fabricantes(); track f.id) { <mat-option [value]="f.id">{{ f.nome }}</mat-option> }
          </mat-select>
          @if (form.controls.fabricanteId.hasError('required')) { <mat-error>O fabricante é obrigatório.</mat-error> }
        </mat-form-field>
      </div>
      <app-galeria-imagens #galeria dono="tabuleiro"
        [donoId]="criadoId() ?? (id() ? +id()! : null)"
        titulo="Imagens do tabuleiro" />
      <div class="gb-actions-bar">
        <a mat-button routerLink="/admin/componentes/tabuleiros">Cancelar</a>
        <button mat-flat-button type="submit" [disabled]="salvando()"><mat-icon>save</mat-icon> Salvar tabuleiro</button>
      </div>
    </form>
  `,
  styles: `.formulario { max-width: 880px; }`,
})
export class TabuleiroForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(TabuleiroService);
  private readonly materialService = inject(MaterialService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly id = input<string>();
  readonly materiais = signal<Material[]>([]);
  readonly fabricantes = signal<Fabricante[]>([]);
  readonly criadoId = signal<number | null>(null);
  readonly salvando = signal(false);
  @ViewChild(GaleriaImagens) private galeria?: GaleriaImagens;

  readonly form = this.fb.group({
    tamanho: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    custoProducao: [null as number | null, [Validators.required, Validators.min(0.01)]],
    materialId: [null as number | null, Validators.required],
    fabricanteId: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    this.materialService.findAll().subscribe({ next: (m) => this.materiais.set(m), error: () => this.aviso('Erro ao carregar materiais.') });
    this.fabricanteService.findTodos().subscribe({ next: (f) => this.fabricantes.set(f), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar fabricantes.')) });
    const id = this.id();
    if (id) {
      this.service.findById(id).subscribe({
        next: (t) => this.form.patchValue({ tamanho: t.tamanho, custoProducao: t.custoProducao, materialId: t.material?.id, fabricanteId: t.fabricante?.id }),
        error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Tabuleiro não encontrado.')),
      });
    }
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto = { tamanho: v.tamanho!.trim(), custoProducao: Number(v.custoProducao), materialId: Number(v.materialId), fabricanteId: Number(v.fabricanteId) };
    const id = this.id();
    const donoId = this.criadoId() ?? (id ? Number(id) : null);
    const salvar$ = donoId
      ? this.service.update(donoId, dto).pipe(switchMap(() => this.galeria!.commit(donoId)))
      : this.service.create(dto).pipe(switchMap((criado) => {
          this.criadoId.set(criado.id);
          return this.galeria!.commit(criado.id);
        }));
    this.salvando.set(true);
    salvar$.subscribe({
      next: () => {
        this.salvando.set(false);
        this.aviso('Tabuleiro salvo com sucesso.');
        this.router.navigateByUrl('/admin/componentes/tabuleiros');
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        aplicarErrosNoForm(this.form, e);
        this.aviso(mensagemErro(e, 'Erro ao salvar o tabuleiro.'));
      },
    });
  }

  private aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}
