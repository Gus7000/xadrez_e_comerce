import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { digitosCpf, formatarCpf, validadorCpf } from '../../core/cpf';
import { errosNoForm, mensagemLoja } from '../../core/erro-loja';
import { formatarTelefone } from '../../core/telefone';
import { MeService, MeuPerfil } from '../../services/me.service';
import { Aviso, Botao } from '../../shared/ui';

/** Mesmo padrão do UsuarioPerfilUpdateDTO para telefone (a API valida de novo). */
export const PADRAO_TELEFONE = /^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/;

/**
 * Mensagem geral do salvar perfil (PUT /me/perfil). Erros de campo (422) e o 409 do CPF vão
 * para embaixo do próprio campo, então aqui devolvem null. Nunca mostra "Erro interno (500)".
 */
export function mensagemSalvarPerfil(e: HttpErrorResponse, campos: string[] = []): string | null {
  if (e.status === 409) return campos.includes('cpf') ? null : 'Este CPF já está cadastrado em outra conta.';
  if (e.status === 502) return 'Não foi possível atualizar seu perfil agora. Tente novamente em instantes.';
  return mensagemLoja(e, 'Não foi possível salvar. Confira o CPF ou tente mais tarde.', campos);
}

/** Nome, CPF (com máscara, aceita com ou sem pontuação) e telefone. */
@Component({
  selector: 'app-form-perfil',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, Aviso, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <mat-form-field appearance="outline" class="largo">
        <mat-label>Nome completo</mat-label>
        <input matInput formControlName="nome" autocomplete="name" maxlength="120">
        @if (form.controls.nome.hasError('required')) { <mat-error>Informe seu nome.</mat-error> }
        @if (form.controls.nome.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>CPF</mat-label>
        <input matInput formControlName="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" maxlength="14"
               (input)="mascararCpf($event)">
        @if (form.controls.cpf.hasError('required')) { <mat-error>Informe seu CPF.</mat-error> }
        @else if (form.controls.cpf.hasError('cpf')) { <mat-error>CPF inválido. Confira os 11 dígitos.</mat-error> }
        @if (form.controls.cpf.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Telefone</mat-label>
        <input matInput formControlName="telefone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(63) 99999-9999" maxlength="15"
               (input)="mascararTelefone($event)">
        @if (form.controls.telefone.hasError('required')) { <mat-error>Informe um telefone.</mat-error> }
        @else if (form.controls.telefone.hasError('pattern')) { <mat-error>Use DDD e número, como (63) 99999-9999.</mat-error> }
        @if (form.controls.telefone.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
      </mat-form-field>
      <div class="acoes">
        @if (retorno(); as r) { <gb-aviso [tipo]="r.tipo">{{ r.texto }}</gb-aviso> }
        <button gbBotao type="submit" [carregando]="salvando()">{{ rotuloSalvar() }}</button>
      </div>
    </form>
  `,
  styles: `
    form { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gb-esp-1) var(--gb-calha); max-width: 45rem; }
    .largo, .acoes { grid-column: 1 / -1; }
    .acoes { display: grid; gap: var(--gb-esp-3); justify-items: start; }
    @media (max-width: 600px) { form { grid-template-columns: 1fr; } }
  `,
})
export class FormPerfil {
  private readonly me = inject(MeService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly perfil = input<MeuPerfil | null>(null);
  readonly rotuloSalvar = input('Salvar dados');
  /** Emitido depois de o PUT dar certo (e o GET /me ser relido pelo MeService). */
  readonly salvo = output<void>();

  readonly salvando = signal(false);
  readonly retorno = signal<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    cpf: ['', [Validators.required, validadorCpf]],
    telefone: ['', [Validators.required, Validators.maxLength(40), Validators.pattern(PADRAO_TELEFONE)]],
  });

  constructor() {
    effect(() => {
      const p = this.perfil();
      if (p) this.form.reset({ nome: p.nome ?? '', cpf: formatarCpf(p.cpf ?? ''), telefone: formatarTelefone(p.telefone) });
    });
  }

  mascararCpf(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    this.form.controls.cpf.setValue(formatarCpf(campo.value));
  }

  mascararTelefone(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    this.form.controls.telefone.setValue(formatarTelefone(campo.value));
  }

  salvar(): void {
    this.retorno.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nome, cpf, telefone } = this.form.getRawValue();
    this.salvando.set(true);
    this.me.atualizarPerfil({ nome: nome.trim(), cpf: digitosCpf(cpf), telefone: formatarTelefone(telefone) }).subscribe({
      next: () => {
        this.salvando.set(false);
        this.retorno.set({ tipo: 'sucesso', texto: 'Dados salvos.' });
        // cadastroCompleto é recalculado pela API: relê o GET /me.
        this.me.perfil().subscribe({ next: () => this.salvo.emit(), error: () => this.salvo.emit() });
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        const campos = errosNoForm(this.form, e, { 409: 'cpf' });
        const texto = mensagemSalvarPerfil(e, campos);
        if (texto) this.retorno.set({ tipo: 'erro', texto });
      },
    });
  }
}
