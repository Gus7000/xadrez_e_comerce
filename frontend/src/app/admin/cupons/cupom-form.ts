import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { startWith, Observable } from 'rxjs';
import { Cupom, CupomRequest, TipoCupom } from '../../models/admin.model';
import { CupomService } from '../../services/cupom.service';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';

function hojeIso(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Data de validade não pode estar no passado (só checado em cupons novos)
function naoPassado(control: AbstractControl): ValidationErrors | null {
  return control.value && control.value < hojeIso() ? { passado: true } : null;
}

// Gaveta lateral "Novo cupom" do protótipo, aberta como MatDialog posicionado à direita.
@Component({
  selector: 'app-cupom-form',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatButtonToggleModule, MatSlideToggleModule, MatIconModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="salvar()" class="gaveta">
      <header>
        <h2 class="gb-serif">{{ cupom ? 'Editar cupom' : 'Novo cupom' }}</h2>
        <button mat-icon-button type="button" mat-dialog-close aria-label="Fechar"><mat-icon>close</mat-icon></button>
      </header>

      <div class="corpo">
        <span class="gb-caps">Código do cupom</span>
        <div class="codigo">
          <mat-form-field appearance="outline">
            <input matInput formControlName="codigo" placeholder="EX: INVERNO20" (input)="maiusculas()" maxlength="30" aria-label="Código do cupom">
            @if (form.controls.codigo.hasError('required')) { <mat-error>O código é obrigatório.</mat-error> }
            @if (form.controls.codigo.hasError('pattern')) { <mat-error>Use letras maiúsculas, números e _ (3 a 30).</mat-error> }
            @if (form.controls.codigo.hasError('apiError')) { <mat-error>{{ form.controls.codigo.getError('apiError') }}</mat-error> }
          </mat-form-field>
          <button mat-stroked-button type="button" (click)="gerarCodigo()">Gerar código</button>
        </div>

        <span class="gb-caps">Tipo de desconto</span>
        <mat-button-toggle-group hideSingleSelectionIndicator formControlName="tipo" class="tipo" aria-label="Tipo de desconto">
          <mat-button-toggle value="PERCENTUAL">Percentual</mat-button-toggle>
          <mat-button-toggle value="FIXO">Valor fixo</mat-button-toggle>
          <mat-button-toggle value="FRETEGRATIS">Frete grátis</mat-button-toggle>
        </mat-button-toggle-group>

        @if (tipo() !== 'FRETEGRATIS') {
          <mat-form-field appearance="outline" class="largo">
            <mat-label>{{ tipo() === 'PERCENTUAL' ? 'Valor (%)' : 'Valor (R$)' }}</mat-label>
            @if (tipo() === 'FIXO') { <span matTextPrefix>R$&nbsp;</span> }
            <input matInput type="number" formControlName="valor" min="0.01" step="0.01">
            @if (tipo() === 'PERCENTUAL') { <span matTextSuffix>%</span> }
            @if (form.controls.valor.hasError('required')) { <mat-error>Informe o valor do desconto.</mat-error> }
            @if (form.controls.valor.hasError('min')) { <mat-error>O valor deve ser maior que zero.</mat-error> }
            @if (form.controls.valor.hasError('max')) { <mat-error>O percentual máximo é 100%.</mat-error> }
          </mat-form-field>
        }

        <div class="duas">
          <mat-form-field appearance="outline">
            <mat-label>Validade</mat-label>
            <input matInput type="date" formControlName="dataValidade">
            @if (form.controls.dataValidade.hasError('passado')) { <mat-error>A validade não pode estar no passado.</mat-error> }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Limite total de usos</mat-label>
            <input matInput type="number" formControlName="usoMaximo" min="1" step="1" placeholder="Ilimitado">
            <mat-hint>Em branco = ilimitado</mat-hint>
            @if (form.controls.usoMaximo.hasError('min')) { <mat-error>Mínimo 1.</mat-error> }
          </mat-form-field>
        </div>

        <div class="toggle">
          <div><strong>Uso único por cliente</strong><span class="gb-muted">Cada cliente usa o cupom uma vez.</span></div>
          <mat-slide-toggle formControlName="porUsuario" aria-label="Uso único por cliente" />
        </div>
        <div class="toggle">
          <div><strong>Cupom ativo</strong><span class="gb-muted">Cupons inativos não podem ser aplicados.</span></div>
          <mat-slide-toggle formControlName="ativo" aria-label="Cupom ativo" />
        </div>
      </div>

      <footer>
        <button mat-stroked-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="salvando()">{{ cupom ? 'Salvar cupom' : 'Criar cupom' }}</button>
      </footer>
    </form>
  `,
  styles: `
    .gaveta { display: flex; flex-direction: column; height: 100%; background: var(--gb-paper); }
    header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid var(--gb-line); }
    header h2 { margin: 0; font-size: 1.75rem; font-weight: 500; }
    .corpo { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 8px; }
    .codigo { display: flex; gap: 12px; align-items: flex-start; }
    .codigo mat-form-field { flex: 1; }
    .codigo button { height: 56px; }
    .codigo input { font-family: ui-monospace, monospace; letter-spacing: .08em; }
    .tipo { display: flex; margin-bottom: 16px; }
    .tipo mat-button-toggle { flex: 1; }
    .largo { width: 100%; }
    .duas { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .toggle { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 14px 0; border-top: 1px solid var(--gb-line); }
    .toggle div { display: flex; flex-direction: column; font-size: .875rem; }
    .toggle span { font-size: .75rem; }
    footer { display: flex; justify-content: flex-end; gap: 12px; padding: 16px 24px; border-top: 1px solid var(--gb-line); }
  `,
})
export class CupomForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CupomService);
  private readonly ref = inject(MatDialogRef<CupomForm>);
  readonly cupom = inject<Cupom | null>(MAT_DIALOG_DATA);

  readonly salvando = signal(false);

  readonly form = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(/^[A-Z0-9_]{3,30}$/)]],
    tipo: ['PERCENTUAL' as TipoCupom, Validators.required],
    valor: [null as number | null],
    dataValidade: [null as string | null, this.cupom ? [] : [naoPassado]],
    usoMaximo: [null as number | null, Validators.min(1)],
    porUsuario: [false],
    ativo: [true],
  });

  readonly tipo = toSignal(this.form.controls.tipo.valueChanges.pipe(startWith(this.form.controls.tipo.value)), { initialValue: 'PERCENTUAL' as TipoCupom });

  ngOnInit(): void {
    this.form.controls.tipo.valueChanges.subscribe((t) => this.regrasDoValor(t ?? 'PERCENTUAL'));
    if (this.cupom) {
      this.form.patchValue({
        codigo: this.cupom.codigo,
        tipo: this.cupom.tipo,
        valor: this.cupom.valor,
        dataValidade: this.cupom.dataValidade,
        usoMaximo: this.cupom.usoMaximo,
        porUsuario: this.cupom.porUsuario,
        ativo: this.cupom.ativo,
      });
    }
    this.regrasDoValor(this.form.controls.tipo.value ?? 'PERCENTUAL');
  }

  // Validação do valor depende do tipo: % até 100, fixo > 0, frete grátis sem valor
  private regrasDoValor(tipo: TipoCupom): void {
    const valor = this.form.controls.valor;
    if (tipo === 'FRETEGRATIS') {
      valor.clearValidators();
      valor.setValue(null);
    } else if (tipo === 'PERCENTUAL') {
      valor.setValidators([Validators.required, Validators.min(0.01), Validators.max(100)]);
    } else {
      valor.setValidators([Validators.required, Validators.min(0.01)]);
    }
    valor.updateValueAndValidity();
  }

  maiusculas(): void {
    const c = this.form.controls.codigo;
    c.setValue((c.value ?? '').toUpperCase().replace(/\s/g, ''), { emitEvent: false });
  }

  gerarCodigo(): void {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const sufixo = Array.from({ length: 6 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
    this.form.controls.codigo.setValue(`GAMBITO_${sufixo}`);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto: CupomRequest = {
      codigo: v.codigo!,
      tipo: v.tipo!,
      valor: v.tipo === 'FRETEGRATIS' ? null : Number(v.valor),
      dataValidade: v.dataValidade || null,
      usoMaximo: v.usoMaximo ? Number(v.usoMaximo) : null,
      porUsuario: !!v.porUsuario,
      ativo: !!v.ativo,
    };
    this.salvando.set(true);
    (this.cupom ? this.service.update(this.cupom.id, dto) : this.service.create(dto) as Observable<unknown>).subscribe({
      next: () => this.ref.close(true),
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        aplicarErrosNoForm(this.form, e);
        if (!this.form.invalid) {
          this.form.controls.codigo.setErrors({ apiError: mensagemErro(e, 'Erro ao salvar o cupom.') });
          this.form.controls.codigo.markAsTouched();
        }
      },
    });
  }
}
