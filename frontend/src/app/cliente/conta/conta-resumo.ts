import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';
import { MeService, MeuPerfil } from '../../services/me.service';
import { Aviso, Avatar, Botao, Esqueleto, TituloSecao } from '../../shared/ui';

const TIPOS_FOTO = new Set(['image/jpeg', 'image/png', 'image/webp']);
const LIMITE_FOTO = 20 * 1024 * 1024;
/** Mesmos padrões do UsuarioPerfilUpdateDTO (a API valida de novo). */
export const PADRAO_CPF = /^(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{11})$/;
export const PADRAO_TELEFONE = /^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/;

/**
 * Mensagem do salvar perfil. Erro do servidor (5xx) nunca aparece como "Erro interno (500)":
 * hoje o caso conhecido é CPF já usado por outra conta (unique em usuario.cpf sem tratamento no backend).
 */
export function mensagemSalvarPerfil(e: HttpErrorResponse): string {
  if (e.status >= 500) return 'Não foi possível salvar. Confira o CPF ou tente mais tarde.';
  return mensagemErro(e, 'Não foi possível salvar seus dados.');
}

type Retorno = { tipo: 'sucesso' | 'erro'; texto: string } | null;

/** "Meus dados": foto de perfil (PUT/DELETE /me/foto) e nome, CPF e telefone (PUT /me/perfil). */
@Component({
  selector: 'app-conta-resumo',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatIconModule, MatInputModule, Aviso, Avatar, Botao, Esqueleto, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <gb-titulo-secao nivel="h1" tamanho="h2" rotulo="Sua conta">Meus dados</gb-titulo-secao>

    @if (perfil(); as perfil) {
      @if (perfil.cadastroCompleto === false) {
        <gb-aviso tipo="aviso" titulo="Complete seu cadastro para comprar.">
          Para fazer pedidos, preencha nome, CPF e telefone abaixo e <a routerLink="/conta/enderecos">cadastre um endereço de entrega</a>.
        </gb-aviso>
      }

      <section class="bloco" aria-labelledby="titulo-foto">
        <h2 id="titulo-foto" class="gb-rotulo">Foto de perfil</h2>
        <div class="foto">
          <gb-avatar [fotoUrl]="me.fotoUrl()" [tamanho]="96" descricao="Sua foto de perfil" />
          <div class="foto-acoes">
            <input #arquivo type="file" hidden accept="image/jpeg,image/png,image/webp" (change)="selecionarFoto($event)">
            <button gbBotao variante="secundario" tamanho="p" type="button" [carregando]="enviandoFoto()" (click)="arquivo.click()">
              <mat-icon>upload</mat-icon> Trocar foto
            </button>
            @if (me.fotoUrl()) {
              <button gbBotao variante="texto" tamanho="p" type="button" [disabled]="enviandoFoto()" (click)="removerFoto()">Remover</button>
            }
            <p class="gb-pequeno">JPG, PNG ou WebP, até 20 MB.</p>
          </div>
        </div>
        @if (retornoFoto(); as r) { <gb-aviso [tipo]="r.tipo">{{ r.texto }}</gb-aviso> }
      </section>

      <section class="bloco" aria-labelledby="titulo-dados">
        <h2 id="titulo-dados" class="gb-rotulo">Dados pessoais</h2>
        <p class="email"><span class="gb-pequeno">E-mail de acesso</span>{{ perfil.email }}</p>
        <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
          <mat-form-field appearance="outline" class="largo">
            <mat-label>Nome completo</mat-label>
            <input matInput formControlName="nome" autocomplete="name" maxlength="120">
            @if (form.controls.nome.hasError('required')) { <mat-error>Informe seu nome.</mat-error> }
            @if (form.controls.nome.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>CPF</mat-label>
            <input matInput formControlName="cpf" inputmode="numeric" placeholder="000.000.000-00" maxlength="14">
            @if (form.controls.cpf.hasError('required')) { <mat-error>Informe seu CPF.</mat-error> }
            @if (form.controls.cpf.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
            @else if (form.controls.cpf.hasError('pattern')) { <mat-error>Use 000.000.000-00 ou só os 11 números.</mat-error> }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Telefone</mat-label>
            <input matInput formControlName="telefone" type="tel" autocomplete="tel" placeholder="(63) 99999-9999" maxlength="40">
            @if (form.controls.telefone.hasError('required')) { <mat-error>Informe um telefone.</mat-error> }
            @if (form.controls.telefone.getError('apiError'); as msg) { <mat-error>{{ msg }}</mat-error> }
            @else if (form.controls.telefone.hasError('pattern')) { <mat-error>Use DDD e número, como (63) 99999-9999.</mat-error> }
          </mat-form-field>
          <div class="acoes">
            @if (retornoDados(); as r) { <gb-aviso [tipo]="r.tipo">{{ r.texto }}</gb-aviso> }
            <button gbBotao type="submit" [carregando]="salvando()">Salvar dados</button>
          </div>
        </form>
      </section>
    } @else if (erro()) {
      <gb-aviso tipo="erro" titulo="Não foi possível carregar seus dados.">
        Tente de novo em instantes. <button gbBotao variante="texto" tamanho="p" type="button" (click)="carregar()">Tentar de novo</button>
      </gb-aviso>
    } @else {
      <div class="bloco" role="status" aria-label="Carregando seus dados">
        <gb-esqueleto [altura]="'96px'" largura="96px" /><gb-esqueleto altura="3.5em" /><gb-esqueleto altura="3.5em" />
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--gb-esp-6); }
    .bloco { display: grid; gap: var(--gb-esp-4); padding-top: var(--gb-esp-5); border-top: 1px solid var(--gb-cor-linha); }
    h2 { margin: 0; }
    gb-aviso a { color: inherit; font-weight: 600; }
    .foto { display: flex; align-items: center; gap: var(--gb-esp-5); flex-wrap: wrap; }
    .foto-acoes { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gb-esp-2); }
    .foto-acoes p { flex-basis: 100%; margin: 0; }
    .email { display: grid; gap: 2px; margin: 0; }
    form { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gb-esp-1) var(--gb-calha); max-width: 720px; }
    .largo, .acoes { grid-column: 1 / -1; }
    .acoes { display: grid; gap: var(--gb-esp-3); justify-items: start; }
    @media (max-width: 600px) { form { grid-template-columns: 1fr; } }
  `,
})
export class ContaResumo {
  protected readonly me = inject(MeService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly perfil = signal<MeuPerfil | null>(null);
  readonly erro = signal(false);
  readonly salvando = signal(false);
  readonly enviandoFoto = signal(false);
  readonly retornoDados = signal<Retorno>(null);
  readonly retornoFoto = signal<Retorno>(null);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    cpf: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(PADRAO_CPF)]],
    telefone: ['', [Validators.required, Validators.maxLength(40), Validators.pattern(PADRAO_TELEFONE)]],
  });

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.erro.set(false);
    this.me.perfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.form.reset({ nome: perfil.nome ?? '', cpf: perfil.cpf ?? '', telefone: perfil.telefone ?? '' });
      },
      error: () => this.erro.set(true),
    });
  }

  salvar(): void {
    this.retornoDados.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nome, cpf, telefone } = this.form.getRawValue();
    this.salvando.set(true);
    this.me.atualizarPerfil({ nome: nome.trim(), cpf: cpf.trim(), telefone: telefone.trim() }).subscribe({
      next: () => {
        this.salvando.set(false);
        this.retornoDados.set({ tipo: 'sucesso', texto: 'Dados salvos.' });
        this.carregar(); // cadastroCompleto é recalculado pela API
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        aplicarErrosNoForm(this.form, e);
        this.retornoDados.set({ tipo: 'erro', texto: mensagemSalvarPerfil(e) });
      },
    });
  }

  selecionarFoto(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = '';
    if (!arquivo) return;
    if (!TIPOS_FOTO.has(arquivo.type)) {
      this.retornoFoto.set({ tipo: 'erro', texto: 'Formato não aceito. Use JPG, PNG ou WebP.' });
      return;
    }
    if (arquivo.size > LIMITE_FOTO) {
      this.retornoFoto.set({ tipo: 'erro', texto: 'Arquivo muito grande. Escolha uma imagem de até 20 MB.' });
      return;
    }
    this.enviandoFoto.set(true);
    this.retornoFoto.set(null);
    this.me.enviarFoto(arquivo).subscribe({
      next: () => { this.enviandoFoto.set(false); this.retornoFoto.set({ tipo: 'sucesso', texto: 'Foto atualizada.' }); },
      error: (e: HttpErrorResponse) => {
        this.enviandoFoto.set(false);
        this.retornoFoto.set({ tipo: 'erro', texto: e.status === 413 ? 'Arquivo muito grande.' : mensagemErro(e, 'Não foi possível atualizar a foto.') });
      },
    });
  }

  removerFoto(): void {
    this.enviandoFoto.set(true);
    this.retornoFoto.set(null);
    this.me.removerFoto().subscribe({
      next: () => { this.enviandoFoto.set(false); this.retornoFoto.set({ tipo: 'sucesso', texto: 'Foto removida.' }); },
      error: (e: HttpErrorResponse) => {
        this.enviandoFoto.set(false);
        this.retornoFoto.set({ tipo: 'erro', texto: mensagemErro(e, 'Não foi possível remover a foto.') });
      },
    });
  }
}
