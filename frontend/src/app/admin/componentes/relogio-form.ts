import { Component, OnInit, ViewChild, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { startWith, switchMap } from 'rxjs';
import { EnumItem, RelogioRequest } from '../../models/admin.model';
import { Fabricante } from '../../models/fabricante.model';
import { DominioService } from '../../services/dominio.service';
import { FabricanteService } from '../../services/fabricante.service';
import { RelogioService } from '../../services/relogio.service';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';
import { GaleriaImagens } from '../shared/galeria-imagens';

type TipoRelogio = 'DIGITAL' | 'ANALOGICO';

// Relógio usa herança JOINED no backend: o JSON leva "tipo" e os campos específicos de cada subclasse.
@Component({
  selector: 'app-relogio-form',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
    MatButtonToggleModule, MatCheckboxModule, MatIconModule, GaleriaImagens],
  template: `
    <form class="gb-card gb-card-pad gb-card-accent formulario" [formGroup]="form" (ngSubmit)="salvar()">
      <h2 class="gb-card-title">{{ id() ? 'Editar relógio' : 'Novo relógio' }}</h2>

      <span class="gb-caps">Tipo de relógio</span>
      <mat-button-toggle-group hideSingleSelectionIndicator formControlName="tipo" class="tipo" aria-label="Tipo de relógio">
        <mat-button-toggle value="ANALOGICO"><mat-icon>schedule</mat-icon> Analógico</mat-button-toggle>
        <mat-button-toggle value="DIGITAL"><mat-icon>timer</mat-icon> Digital</mat-button-toggle>
      </mat-button-toggle-group>
      @if (id()) { <p class="gb-muted dica">O tipo não pode ser trocado na edição.</p> }

      <div class="gb-form-grid">
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Modelo</mat-label>
          <input matInput formControlName="modelo">
          @if (form.controls.modelo.hasError('required')) { <mat-error>O modelo é obrigatório.</mat-error> }
          @if (form.controls.modelo.hasError('apiError')) { <mat-error>{{ form.controls.modelo.getError('apiError') }}</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Dimensões</mat-label>
          <input matInput formControlName="dimensoes" placeholder="Ex.: 18x10x6 cm">
          @if (form.controls.dimensoes.hasError('required')) { <mat-error>As dimensões são obrigatórias.</mat-error> }
        </mat-form-field>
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

      <h3 class="gb-serif especificos">Específicos do relógio {{ tipo() === 'DIGITAL' ? 'digital' : 'analógico' }}</h3>
      @if (tipo() === 'DIGITAL') {
        <div class="gb-form-grid">
          <mat-form-field appearance="outline" class="gb-col-4">
            <mat-label>Incremento (segundos)</mat-label>
            <input matInput type="number" formControlName="incremento" min="0" step="1">
            @if (form.controls.incremento.hasError('required')) { <mat-error>Obrigatório.</mat-error> }
          </mat-form-field>
          <mat-form-field appearance="outline" class="gb-col-8">
            <mat-label>Modos de tempo</mat-label>
            <mat-select formControlName="modoTempo" multiple>
              @for (m of modos(); track m.id) { <mat-option [value]="m.nome.toUpperCase()">{{ m.nome }}</mat-option> }
            </mat-select>
            @if (form.controls.modoTempo.hasError('required')) { <mat-error>Selecione ao menos um modo.</mat-error> }
          </mat-form-field>
          <div class="gb-col-12 checks">
            <mat-checkbox formControlName="displayDuplo">Display duplo</mat-checkbox>
            <mat-checkbox formControlName="temBuzzer">Tem buzzer</mat-checkbox>
          </div>
        </div>
      } @else {
        <div class="gb-form-grid">
          <mat-form-field appearance="outline" class="gb-col-6">
            <mat-label>Mecanismo</mat-label>
            <mat-select formControlName="mecanismo">
              @for (m of mecanismos(); track m.id) { <mat-option [value]="m.id">{{ m.nome }}</mat-option> }
            </mat-select>
            @if (form.controls.mecanismo.hasError('required')) { <mat-error>O mecanismo é obrigatório.</mat-error> }
          </mat-form-field>
          <div class="gb-col-6 checks">
            <mat-checkbox formControlName="temBandeira">Tem bandeira</mat-checkbox>
            <mat-checkbox formControlName="necessitaPilha">Necessita pilha</mat-checkbox>
          </div>
        </div>
      }

      <app-galeria-imagens #galeria dono="relogio"
        [donoId]="criadoId() ?? (id() ? +id()! : null)"
        titulo="Imagens do relógio" />
      <div class="gb-actions-bar">
        <a mat-button routerLink="/admin/componentes/relogios">Cancelar</a>
        <button mat-flat-button type="submit" [disabled]="salvando()"><mat-icon>save</mat-icon> Salvar relógio</button>
      </div>
    </form>
  `,
  styles: `
    .formulario { max-width: 880px; }
    .tipo { margin: 8px 0 4px; display: flex; width: fit-content; }
    .dica { font-size: .75rem; margin: 4px 0 0; }
    .especificos { font-size: 1.25rem; font-weight: 500; margin: 8px 0 16px; padding-top: 16px; border-top: 1px solid var(--gb-line); }
    .checks { display: flex; gap: 24px; align-items: center; min-height: 56px; }
    .gb-form-grid { margin-top: 16px; }
  `,
})
export class RelogioForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(RelogioService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly dominio = inject(DominioService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly id = input<string>();
  readonly fabricantes = signal<Fabricante[]>([]);
  readonly modos = signal<EnumItem[]>([]);
  readonly mecanismos = signal<EnumItem[]>([]);
  readonly criadoId = signal<number | null>(null);
  readonly salvando = signal(false);
  @ViewChild(GaleriaImagens) private galeria?: GaleriaImagens;

  readonly form = this.fb.group({
    tipo: ['ANALOGICO' as TipoRelogio, Validators.required],
    modelo: ['', Validators.required],
    dimensoes: ['', Validators.required],
    fabricanteId: [null as number | null, Validators.required],
    custoProducao: [null as number | null, [Validators.required, Validators.min(0.01)]],
    // digital
    incremento: [null as number | null, Validators.required],
    modoTempo: [[] as string[], Validators.required],
    displayDuplo: [false],
    temBuzzer: [false],
    // analógico
    mecanismo: [null as number | null, Validators.required],
    temBandeira: [false],
    necessitaPilha: [false],
  });

  readonly tipo = toSignal(this.form.controls.tipo.valueChanges.pipe(startWith(this.form.controls.tipo.value)), { initialValue: 'ANALOGICO' as TipoRelogio });

  ngOnInit(): void {
    this.form.controls.tipo.valueChanges.subscribe((t) => this.ajustarCampos(t ?? 'ANALOGICO'));
    this.ajustarCampos('ANALOGICO');

    this.fabricanteService.findTodos().subscribe({ next: (f) => this.fabricantes.set(f), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar fabricantes.')) });
    this.dominio.modosTempo().subscribe({ next: (m) => this.modos.set(m) });
    this.dominio.mecanismos().subscribe({ next: (m) => this.mecanismos.set(m) });

    const id = this.id();
    if (!id) return;
    this.form.controls.tipo.disable({ emitEvent: false });
    this.service.findById(id).subscribe({
      next: (r) => {
        const tipo: TipoRelogio = r.relogioDigital ? 'DIGITAL' : 'ANALOGICO';
        this.form.controls.tipo.setValue(tipo);
        this.ajustarCampos(tipo);
        this.form.patchValue({
          modelo: r.modelo,
          dimensoes: r.dimensoes,
          fabricanteId: r.fabricante?.id,
          custoProducao: r.custoProducao,
          incremento: r.relogioDigital?.incremento ?? null,
          modoTempo: (r.relogioDigital?.modoTempo ?? []).map((m) => m.toUpperCase()),
          displayDuplo: r.relogioDigital?.displayDuplo ?? false,
          temBuzzer: r.relogioDigital?.temBuzzer ?? false,
          mecanismo: r.relogioAnalogico?.mecanismo?.id ?? null,
          temBandeira: r.relogioAnalogico?.temBandeira ?? false,
          necessitaPilha: r.relogioAnalogico?.necessitaPilha ?? false,
        });
      },
      error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Relógio não encontrado.')),
    });
  }

  // Desabilita os campos do outro tipo para não bloquearem a validação
  private ajustarCampos(tipo: TipoRelogio): void {
    const digitais = ['incremento', 'modoTempo', 'displayDuplo', 'temBuzzer'] as const;
    const analogicos = ['mecanismo', 'temBandeira', 'necessitaPilha'] as const;
    digitais.forEach((c) => (tipo === 'DIGITAL' ? this.form.controls[c].enable() : this.form.controls[c].disable()));
    analogicos.forEach((c) => (tipo === 'ANALOGICO' ? this.form.controls[c].enable() : this.form.controls[c].disable()));
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const base = { modelo: v.modelo!.trim(), dimensoes: v.dimensoes!.trim(), fabricanteId: Number(v.fabricanteId), custoProducao: Number(v.custoProducao) };
    const dto: RelogioRequest =
      v.tipo === 'DIGITAL'
        ? { tipo: 'DIGITAL', ...base, incremento: Number(v.incremento), modoTempo: v.modoTempo ?? [], displayDuplo: !!v.displayDuplo, temBuzzer: !!v.temBuzzer }
        : { tipo: 'ANALOGICO', ...base, mecanismo: Number(v.mecanismo), temBandeira: !!v.temBandeira, necessitaPilha: !!v.necessitaPilha };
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
        this.aviso('Relógio salvo com sucesso.');
        this.router.navigateByUrl('/admin/componentes/relogios');
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        aplicarErrosNoForm(this.form, e);
        this.aviso(mensagemErro(e, 'Erro ao salvar o relógio.'));
      },
    });
  }

  private aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}
