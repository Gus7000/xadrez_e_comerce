import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { errosNoForm, mensagemLoja } from '../../core/erro-loja';
import { Cidade, EnderecoRequest, EnderecoResponse, Estado } from '../../models/endereco.model';
import { EnderecoService } from '../../services/endereco.service';
import { Aviso, Botao } from '../../shared/ui';

/**
 * Formulário de endereço com busca de CEP (GET /ceps/{cep} → ViaCEP, cidade pelo código IBGE).
 * Usado em "Endereços" (conta) e no checkout, sem sair da página. Emite o endereço salvo.
 */
@Component({
  selector: 'app-form-endereco',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressBarModule, MatSelectModule, Aviso, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (consultandoCep()) { <mat-progress-bar mode="indeterminate" aria-label="Consultando CEP" /> }
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <div class="cep-linha">
        <mat-form-field appearance="outline" class="cep" subscriptSizing="dynamic">
          <mat-label>CEP</mat-label>
          <input matInput formControlName="cep" placeholder="00000-000" maxlength="9"
                 (input)="mascaraCep($event)">
          @if (form.controls.cep.hasError('required')) { <mat-error>O CEP é obrigatório.</mat-error> }
          @if (form.controls.cep.hasError('pattern')) { <mat-error>Informe um CEP válido.</mat-error> }
          @if (form.controls.cep.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
        <button gbBotao variante="secundario" type="button" class="buscar-cep" [carregando]="consultandoCep()"
                [disabled]="normalizarCep(form.controls.cep.value).length !== 8"
                (click)="consultarCep()">
          <mat-icon>search</mat-icon> Buscar CEP
        </button>
      </div>
      <div class="duas-colunas">
        <mat-form-field appearance="outline">
          <mat-label>Rua</mat-label>
          <input matInput formControlName="rua" maxlength="150">
          @if (form.controls.rua.hasError('required')) { <mat-error>A rua é obrigatória.</mat-error> }
          @if (form.controls.rua.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
        <mat-form-field appearance="outline" class="numero">
          <mat-label>Número</mat-label>
          <input matInput formControlName="numero" maxlength="20">
          @if (form.controls.numero.hasError('required')) { <mat-error>Obrigatório.</mat-error> }
          @if (form.controls.numero.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
      </div>
      <mat-form-field appearance="outline">
        <mat-label>Complemento</mat-label>
        <input matInput formControlName="complemento" maxlength="100">
        @if (form.controls.complemento.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Bairro</mat-label>
        <input matInput formControlName="bairro" maxlength="80">
        @if (form.controls.bairro.hasError('required')) { <mat-error>O bairro é obrigatório.</mat-error> }
        @if (form.controls.bairro.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
      <div class="duas-colunas">
        <mat-form-field appearance="outline">
          <mat-label>UF</mat-label>
          <mat-select formControlName="estadoId" (selectionChange)="selecionarEstado($event.value)">
            @for (estado of estados(); track estado.id) { <mat-option [value]="estado.id">{{ estado.uf }} - {{ estado.nome }}</mat-option> }
          </mat-select>
          @if (form.controls.estadoId.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Município</mat-label>
          <mat-select formControlName="cidadeId">
            @for (cidade of cidades(); track cidade.id) { <mat-option [value]="cidade.id">{{ cidade.nome }}</mat-option> }
          </mat-select>
          @if (form.controls.cidadeId.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
              </mat-form-field>
      </div>
      <div class="acoes">
        @if (retorno(); as r) { <gb-aviso [tipo]="r.tipo">{{ r.texto }}</gb-aviso> }
        @if (cancelavel()) { <button gbBotao variante="texto" type="button" (click)="cancelar()">{{ endereco() ? 'Cancelar edição' : 'Cancelar' }}</button> }
        <button gbBotao type="submit" [carregando]="salvando()">{{ rotuloSalvar() }}</button>
      </div>
    </form>
  `,
  styles: `
    :host { display: block; }
    form { display: grid; gap: var(--gb-esp-1); padding-top: var(--gb-esp-3); }
    mat-form-field { width: 100%; }
    .duas-colunas { display: grid; grid-template-columns: minmax(0, 1fr) 180px; gap: var(--gb-esp-3); }
    .numero { min-width: 0; }
    .cep { max-width: 220px; }
    .cep-linha { display: flex; align-items: flex-start; gap: var(--gb-esp-3); margin-bottom: var(--gb-esp-4); }
    .buscar-cep { margin-top: 4px; }
    .acoes { display: flex; justify-content: flex-end; align-items: center; flex-wrap: wrap; gap: var(--gb-esp-2); }
    .acoes gb-aviso { flex-basis: 100%; }
    @media (max-width: 600px) { .duas-colunas { grid-template-columns: 1fr; } .cep-linha { flex-direction: column; align-items: stretch; } .cep { max-width: none; } }
  `,
})
export class FormEndereco {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(EnderecoService);

  /** Endereço em edição (null = novo). */
  readonly endereco = input<EnderecoResponse | null>(null);
  readonly cancelavel = input(false);
  readonly rotuloSalvar = input('Salvar endereço');
  readonly salvo = output<EnderecoResponse | null>();
  readonly cancelado = output<void>();

  readonly estados = signal<Estado[]>([]);
  readonly cidades = signal<Cidade[]>([]);
  readonly consultandoCep = signal(false);
  readonly salvando = signal(false);
  readonly retorno = signal<{ tipo: 'erro' | 'aviso'; texto: string } | null>(null);

  readonly form = this.fb.group({
    rua: ['', [Validators.required, Validators.maxLength(150)]],
    numero: ['', [Validators.required, Validators.maxLength(20)]],
    complemento: ['', Validators.maxLength(100)],
    bairro: ['', [Validators.required, Validators.maxLength(80)]],
    cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
    estadoId: [null as number | null, Validators.required],
    cidadeId: [null as number | null, Validators.required],
  });

  constructor() {
    this.service.findEstados().subscribe({ next: (estados) => this.estados.set(estados) });
    effect(() => {
      const e = this.endereco();
      this.retorno.set(null);
      if (!e) {
        this.form.reset();
        return;
      }
      this.form.patchValue({
        rua: e.rua, numero: e.numero, complemento: e.complemento, bairro: e.bairro,
        cep: this.formatarCep(this.normalizarCep(e.cep)), estadoId: e.estado?.id, cidadeId: e.cidadeId,
      });
      if (e.estado?.id != null) this.carregarCidades(e.estado.id, e.cidadeId);
    });
  }

  consultarCep(): void {
    const cep = this.normalizarCep(this.form.controls.cep.value);
    if (cep.length !== 8) {
      this.form.controls.cep.setErrors({ pattern: true });
      return;
    }
    this.retorno.set(null);
    this.form.controls.cep.setValue(this.formatarCep(cep), { emitEvent: false });
    this.form.controls.estadoId.reset();
    this.form.controls.cidadeId.reset();
    this.cidades.set([]);
    this.consultandoCep.set(true);
    this.service.consultarCep(cep).subscribe({
      next: (resposta) => {
        this.consultandoCep.set(false);
        if (resposta.erro || !resposta.ibge) {
          this.retorno.set({ tipo: 'aviso', texto: 'CEP não encontrado. Confira os números ou preencha o endereço à mão.' });
          return;
        }
        this.form.patchValue({ rua: resposta.logradouro, bairro: resposta.bairro, complemento: resposta.complemento, cep: this.formatarCep(resposta.cep || cep) });
        this.service.findCidadeByCodigoIbge(resposta.ibge).subscribe({
          next: (cidade) => {
            this.form.controls.estadoId.setValue(cidade.estadoId);
            this.carregarCidades(cidade.estadoId, cidade.id);
          },
          error: () => this.retorno.set({ tipo: 'aviso', texto: 'O município deste CEP não está cadastrado. Escolha UF e município.' }),
        });
      },
      error: () => {
        this.consultandoCep.set(false);
        this.retorno.set({ tipo: 'aviso', texto: 'Não foi possível consultar o CEP agora. Preencha o endereço à mão.' });
      },
    });
  }

  mascaraCep(event: Event): void {
    const cep = this.normalizarCep((event.target as HTMLInputElement).value);
    this.form.controls.cep.setValue(this.formatarCep(cep), { emitEvent: false });
  }

  selecionarEstado(estadoId: number | null): void {
    this.form.controls.cidadeId.reset();
    this.cidades.set([]);
    if (estadoId != null) this.carregarCidades(estadoId);
  }

  cancelar(): void {
    this.form.reset();
    this.retorno.set(null);
    this.cancelado.emit();
  }

  salvar(): void {
    this.retorno.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valor = this.form.getRawValue();
    const corpo: EnderecoRequest = {
      rua: valor.rua!,
      numero: valor.numero!,
      complemento: valor.complemento || '',
      bairro: valor.bairro!,
      cep: this.formatarCep(this.normalizarCep(valor.cep)),
      cidadeId: valor.cidadeId!,
    };
    const editando = this.endereco();
    this.salvando.set(true);
    const falhar = (erro: HttpErrorResponse) => {
      this.salvando.set(false);
      const campos = errosNoForm(this.form, erro);
      const texto = mensagemLoja(erro, 'Não foi possível salvar o endereço agora. Tente de novo em instantes.', campos);
      if (texto) this.retorno.set({ tipo: 'erro', texto });
    };
    if (!editando) {
      this.service.create(corpo).subscribe({
        next: (novo) => { this.salvando.set(false); this.form.reset(); this.salvo.emit(novo); },
        error: falhar,
      });
      return;
    }
    this.service.update(editando.id, corpo).subscribe({
      next: () => { this.salvando.set(false); this.form.reset(); this.salvo.emit(null); },
      error: falhar,
    });
  }

  private carregarCidades(estadoId: number, cidadeId?: number): void {
    this.service.findCidadesByEstado(estadoId).subscribe({
      next: (cidades) => {
        this.cidades.set(cidades);
        if (cidadeId != null) this.form.controls.cidadeId.setValue(cidadeId);
      },
    });
  }

  protected normalizarCep(valor: unknown): string {
    return String(valor ?? '').replace(/\D/g, '').slice(0, 8);
  }

  private formatarCep(cep: string): string {
    const digitos = this.normalizarCep(cep);
    return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
  }
}
