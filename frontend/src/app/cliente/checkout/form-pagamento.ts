import { ChangeDetectionStrategy, Component, DestroyRef, inject, output, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { merge } from 'rxjs';
import { PagamentoRequest, TipoPagamento } from '../../models/checkout.model';
import { Aviso } from '../../shared/ui';

/** Os quatro tipos que o PagamentoDTO aceita (discriminador "tipo"). */
export const METODOS: { tipo: TipoPagamento; rotulo: string; icone: string; ajuda: string }[] = [
  { tipo: 'PIX', rotulo: 'Pix', icone: 'qr_code_2', ajuda: 'Ao finalizar, o QR Code e o código Pix copia e cola aparecem na página do pedido, com o prazo para pagar. O pedido muda para pago sozinho.' },
  { tipo: 'BOLETO', rotulo: 'Boleto', icone: 'receipt', ajuda: 'A linha digitável aparece no pedido depois de finalizar.' },
  { tipo: 'CARTAO_CREDITO', rotulo: 'Cartão de crédito', icone: 'credit_card', ajuda: '' },
  { tipo: 'CARTAO_DEBITO', rotulo: 'Cartão de débito', icone: 'payments', ajuda: '' },
];

/** O DTO aceita qualquer texto em "bandeira"; oferecemos as mais comuns. */
export const BANDEIRAS = ['Visa', 'Mastercard', 'Elo', 'American Express', 'Hipercard'];
export const PARCELAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');
function numeroCartao(c: AbstractControl): ValidationErrors | null {
  const d = soDigitos(c.value);
  return !d || /^\d{13,19}$/.test(d) ? null : { numero: true };
}

/**
 * Dados de pagamento. Ficam só na memória deste componente: nunca vão para localStorage,
 * sessionStorage, log ou URL. A cada mudança emite o corpo pronto do DTO (ou null se inválido).
 */
@Component({
  selector: 'app-form-pagamento',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatRadioModule, MatSelectModule, Aviso],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <gb-aviso tipo="info" titulo="Pagamento simulado.">
      Nenhuma cobrança real é feita. Não use os dados de um cartão verdadeiro.
    </gb-aviso>

    <mat-radio-group class="metodos" aria-label="Forma de pagamento" [value]="tipo()" (change)="escolher($event.value)">
      @for (m of metodos; track m.tipo) {
        <mat-radio-button [value]="m.tipo" class="metodo" [class.ativo]="tipo() === m.tipo">
          <span class="rotulo"><mat-icon aria-hidden="true">{{ m.icone }}</mat-icon>{{ m.rotulo }}</span>
        </mat-radio-button>
      }
    </mat-radio-group>

    @if (ajuda(); as a) { <p class="gb-pequeno ajuda">{{ a }}</p> }

    @if (tipo() === 'CARTAO_CREDITO' || tipo() === 'CARTAO_DEBITO') {
      <form [formGroup]="cartao" class="cartao" autocomplete="off" (submit)="$event.preventDefault()">
        @if (tipo() === 'CARTAO_CREDITO') {
          <mat-form-field appearance="outline">
            <mat-label>Bandeira</mat-label>
            <mat-select formControlName="bandeira">
              @for (b of bandeiras; track b) { <mat-option [value]="b">{{ b }}</mat-option> }
            </mat-select>
            @if (cartao.controls.bandeira.hasError('required')) { <mat-error>Escolha a bandeira.</mat-error> }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Parcelas</mat-label>
            <mat-select formControlName="parcelas">
              @for (p of parcelas; track p) { <mat-option [value]="p">{{ p === 1 ? 'À vista' : p + ' vezes' }}</mat-option> }
            </mat-select>
          </mat-form-field>
        } @else {
          <mat-form-field appearance="outline" class="largo">
            <mat-label>Banco</mat-label>
            <input matInput formControlName="banco" maxlength="80">
            @if (cartao.controls.banco.hasError('required')) { <mat-error>Informe o banco.</mat-error> }
          </mat-form-field>
        }
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Nome impresso no cartão</mat-label>
          <input matInput formControlName="nomeTitular" maxlength="120" autocomplete="off">
          @if (cartao.controls.nomeTitular.hasError('required')) { <mat-error>Informe o nome do titular.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Número do cartão</mat-label>
          <input matInput formControlName="numeroCartao" inputmode="numeric" autocomplete="off" maxlength="23"
                 placeholder="0000 0000 0000 0000" (input)="mascararNumero($event)">
          @if (cartao.controls.numeroCartao.hasError('required')) { <mat-error>Informe o número do cartão.</mat-error> }
          @else if (cartao.controls.numeroCartao.hasError('numero')) { <mat-error>O número tem de 13 a 19 dígitos.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>CVV</mat-label>
          <input matInput formControlName="cvv" inputmode="numeric" autocomplete="off" maxlength="4">
          @if (cartao.controls.cvv.hasError('required')) { <mat-error>Informe o CVV.</mat-error> }
          @else if (cartao.controls.cvv.hasError('pattern')) { <mat-error>3 ou 4 dígitos.</mat-error> }
        </mat-form-field>
      </form>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--gb-esp-4); }
    .metodos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--gb-esp-3); }
    .metodo { border: 1px solid var(--gb-cor-linha); border-radius: var(--gb-raio-2); padding: var(--gb-esp-2) var(--gb-esp-3); }
    .metodo.ativo { border-color: var(--gb-cor-acento); background: var(--gb-cor-acento-08); }
    .rotulo { display: inline-flex; align-items: center; gap: var(--gb-esp-2); }
    .rotulo .mat-icon { color: var(--gb-cor-acento); }
    .ajuda { margin: 0; color: var(--gb-cor-texto-2); }
    .cartao { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gb-esp-1) var(--gb-calha); }
    .largo { grid-column: 1 / -1; }
    @media (max-width: 560px) { .metodos, .cartao { grid-template-columns: 1fr; } }
  `,
})
export class FormPagamento {
  private readonly fb = inject(NonNullableFormBuilder);
  /** Corpo do PagamentoDTO pronto para enviar, ou null enquanto faltar algo. */
  readonly mudou = output<PagamentoRequest | null>();

  protected readonly metodos = METODOS;
  protected readonly bandeiras = BANDEIRAS;
  protected readonly parcelas = PARCELAS;
  readonly tipo = signal<TipoPagamento | null>(null);
  protected readonly ajuda = () => METODOS.find((m) => m.tipo === this.tipo())?.ajuda ?? '';

  readonly cartao = this.fb.group({
    bandeira: ['', Validators.required],
    parcelas: [1, [Validators.required, Validators.min(1)]],
    banco: ['', Validators.required],
    nomeTitular: ['', Validators.required],
    numeroCartao: ['', [Validators.required, numeroCartao]],
    cvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]],
  });

  constructor() {
    const sub = merge(this.cartao.valueChanges, this.cartao.statusChanges).subscribe(() => this.emitir());
    // Saiu da tela: apaga os dados do cartão da memória.
    inject(DestroyRef).onDestroy(() => { sub.unsubscribe(); this.cartao.reset(); });
  }

  escolher(tipo: TipoPagamento): void {
    this.tipo.set(tipo);
    const credito = tipo === 'CARTAO_CREDITO';
    const debito = tipo === 'CARTAO_DEBITO';
    this.alternar('bandeira', credito);
    this.alternar('parcelas', credito);
    this.alternar('banco', debito);
    for (const c of ['nomeTitular', 'numeroCartao', 'cvv'] as const) this.alternar(c, credito || debito);
    this.emitir();
  }

  mascararNumero(evento: Event): void {
    const d = soDigitos((evento.target as HTMLInputElement).value).slice(0, 19);
    this.cartao.controls.numeroCartao.setValue(d.replace(/(\d{4})(?=\d)/g, '$1 '));
  }

  /** Monta só os campos que o DTO do tipo pede. */
  dados(): PagamentoRequest | null {
    const tipo = this.tipo();
    if (!tipo) return null;
    if (tipo === 'PIX' || tipo === 'BOLETO') return { tipo };
    if (this.cartao.invalid) return null;
    const v = this.cartao.getRawValue();
    const comum = { nomeTitular: v.nomeTitular.trim(), numeroCartao: soDigitos(v.numeroCartao), cvv: v.cvv };
    return tipo === 'CARTAO_CREDITO'
      ? { tipo, bandeira: v.bandeira, parcelas: v.parcelas, ...comum }
      : { tipo, banco: v.banco.trim(), ...comum };
  }

  private alternar(nome: keyof typeof this.cartao.controls, ativo: boolean): void {
    const c = this.cartao.controls[nome];
    if (ativo) c.enable({ emitEvent: false });
    else c.disable({ emitEvent: false });
  }

  private emitir(): void {
    this.mudou.emit(this.dados());
  }
}
