import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { Cidade, EnderecoRequest, EnderecoResponse, Estado } from '../../models/endereco.model';
import { EnderecoService } from '../../services/endereco.service';

@Component({
  selector: 'app-enderecos-cliente',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatSnackBarModule, MatProgressBarModule],
  template: `
    <section class="pagina">
      <a class="voltar" routerLink="/conta"><mat-icon>arrow_back</mat-icon> Minha conta</a>
      <header>
        <span class="eyebrow">Área do cliente</span>
        <h1>Meus endereços</h1>
      </header>

      <div class="conteudo">
        <article class="painel formulario">
          <h2>{{ editandoId() === null ? 'Novo endereço' : 'Editar endereço' }}</h2>
          @if (consultandoCep()) { <mat-progress-bar mode="indeterminate" /> }
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="cep-linha">
              <mat-form-field appearance="outline" class="cep" subscriptSizing="dynamic">
                <mat-label>CEP</mat-label>
                <input matInput formControlName="cep" placeholder="00000-000" maxlength="9"
                       (input)="mascaraCep($event)">
                @if (form.controls.cep.hasError('required')) { <mat-error>O CEP é obrigatório.</mat-error> }
                @if (form.controls.cep.hasError('pattern')) { <mat-error>Informe um CEP válido.</mat-error> }
              </mat-form-field>
              <button mat-stroked-button type="button" class="buscar-cep"
                      [disabled]="consultandoCep() || normalizarCep(form.controls.cep.value).length !== 8"
                      (click)="consultarCep()">
                <mat-icon>search</mat-icon>
                {{ consultandoCep() ? 'Buscando...' : 'Buscar CEP' }}
              </button>
            </div>
            <div class="duas-colunas">
              <mat-form-field appearance="outline">
                <mat-label>Rua</mat-label>
                <input matInput formControlName="rua" maxlength="150">
                @if (form.controls.rua.hasError('required')) { <mat-error>A rua é obrigatória.</mat-error> }
              </mat-form-field>
              <mat-form-field appearance="outline" class="numero">
                <mat-label>Número</mat-label>
                <input matInput formControlName="numero" maxlength="20">
                @if (form.controls.numero.hasError('required')) { <mat-error>Obrigatório.</mat-error> }
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline">
              <mat-label>Complemento</mat-label>
              <input matInput formControlName="complemento" maxlength="100">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Bairro</mat-label>
              <input matInput formControlName="bairro" maxlength="80">
              @if (form.controls.bairro.hasError('required')) { <mat-error>O bairro é obrigatório.</mat-error> }
            </mat-form-field>
            <div class="duas-colunas">
              <mat-form-field appearance="outline">
                <mat-label>UF</mat-label>
                <mat-select formControlName="estadoId" (selectionChange)="selecionarEstado($event.value)">
                  @for (estado of estados(); track estado.id) { <mat-option [value]="estado.id">{{ estado.uf }} - {{ estado.nome }}</mat-option> }
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Município</mat-label>
                <mat-select formControlName="cidadeId">
                  @for (cidade of cidades(); track cidade.id) { <mat-option [value]="cidade.id">{{ cidade.nome }}</mat-option> }
                </mat-select>
              </mat-form-field>
            </div>
            <div class="acoes">
              @if (editandoId() !== null) { <button mat-button type="button" (click)="cancelar()">Cancelar edição</button> }
              <button mat-flat-button type="submit" [disabled]="salvando()">{{ salvando() ? 'Salvando...' : 'Salvar endereço' }}</button>
            </div>
          </form>
        </article>

        <article class="painel lista">
          <h2>Endereços cadastrados</h2>
          @if (carregando()) {
            <p class="vazio">Carregando endereços...</p>
          } @else if (!enderecos().length) {
            <p class="vazio"><mat-icon>location_off</mat-icon>Nenhum endereço cadastrado.</p>
          } @else {
            @for (endereco of enderecos(); track endereco.id) {
              <div class="endereco">
                <div>
                  <strong>{{ endereco.rua }}, {{ endereco.numero }}</strong>
                  <span>{{ endereco.bairro }} · {{ endereco.cidade }} - {{ endereco.estado?.uf }} · {{ endereco.cep }}</span>
                  @if (endereco.complemento) { <small>{{ endereco.complemento }}</small> }
                </div>
                <div class="acoes-item">
                  <button mat-icon-button type="button" aria-label="Editar endereço" (click)="editar(endereco)"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button type="button" class="excluir" aria-label="Excluir endereço" (click)="excluir(endereco)"><mat-icon>delete</mat-icon></button>
                </div>
              </div>
            }
          }
        </article>
      </div>
    </section>
  `,
  styles: `
    .pagina { max-width: 1180px; margin: 0 auto; padding: 32px 40px 72px; }
    .voltar { display: inline-flex; align-items: center; gap: 6px; color: var(--gb-ink-2); text-decoration: none; margin-bottom: 24px; }
    .eyebrow { color: var(--gb-brass); font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
    h1 { margin: 6px 0 24px; font-family: var(--gb-serif); font-size: 42px; font-weight: 500; }
    .conteudo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(300px, .85fr); gap: 20px; align-items: start; }
    .painel { border: 1px solid var(--gb-line); background: var(--gb-surface); padding: 24px; }
    h2 { margin: 0 0 18px; font-family: var(--gb-serif); font-size: 24px; font-weight: 500; }
    form { display: grid; gap: 4px; padding-top: 12px; }
    mat-form-field { width: 100%; }
    .duas-colunas { display: grid; grid-template-columns: minmax(0, 1fr) 180px; gap: 12px; }
    .duas-colunas:first-of-type { grid-template-columns: minmax(0, 1fr) 180px; }
    .numero { min-width: 0; }
    .cep { max-width: 220px; }
    .cep-linha { display: flex; align-items: center; gap: 12px; }
    .buscar-cep { min-height: 56px; margin: 0; }
    .acoes { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
    .lista { padding: 24px 24px 12px; }
    .endereco { display: flex; justify-content: space-between; gap: 12px; padding: 16px 0; border-bottom: 1px solid var(--gb-line); }
    .endereco:last-child { border-bottom: 0; }
    .endereco div:first-child { display: grid; gap: 4px; }
    .endereco span, .endereco small { color: var(--gb-muted); }
    .acoes-item { display: flex; flex-shrink: 0; }
    .excluir { color: var(--gb-danger); }
    .vazio { min-height: 120px; display: grid; place-items: center; color: var(--gb-muted); text-align: center; }
    .vazio mat-icon { color: var(--gb-brass); }
    @media (max-width: 840px) { .conteudo { grid-template-columns: 1fr; } }
    @media (max-width: 600px) { .pagina { padding: 24px 16px 48px; } .duas-colunas { grid-template-columns: 1fr; } .cep-linha { align-items: stretch; } .cep { max-width: none; flex: 1; } .buscar-cep { align-self: center; } }
  `,
})
export class EnderecosCliente implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(EnderecoService);
  private readonly snackBar = inject(MatSnackBar);

  readonly estados = signal<Estado[]>([]);
  readonly cidades = signal<Cidade[]>([]);
  readonly enderecos = signal<EnderecoResponse[]>([]);
  readonly editandoId = signal<number | null>(null);
  readonly consultandoCep = signal(false);
  readonly carregando = signal(true);
  readonly salvando = signal(false);

  readonly form = this.fb.group({
    rua: ['', [Validators.required, Validators.maxLength(150)]],
    numero: ['', [Validators.required, Validators.maxLength(20)]],
    complemento: ['', Validators.maxLength(100)],
    bairro: ['', [Validators.required, Validators.maxLength(80)]],
    cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
    estadoId: [null as number | null, Validators.required],
    cidadeId: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    this.carregarEstados();
    this.carregarEnderecos();
  }

  consultarCep(): void {
    const cep = this.normalizarCep(this.form.controls.cep.value);
    if (cep.length !== 8) {
      this.form.controls.cep.setErrors({ pattern: true });
      return;
    }
    this.form.controls.cep.setValue(this.formatarCep(cep), { emitEvent: false });
    this.form.controls.estadoId.reset();
    this.form.controls.cidadeId.reset();
    this.cidades.set([]);
    this.consultandoCep.set(true);
    this.service.consultarCep(cep).subscribe({
      next: (resposta) => {
        this.consultandoCep.set(false);
        if (resposta.erro || !resposta.ibge) {
          this.aviso('CEP não encontrado.');
          return;
        }
        this.form.patchValue({ rua: resposta.logradouro, bairro: resposta.bairro, complemento: resposta.complemento, cep: this.formatarCep(resposta.cep || cep) });
        this.service.findCidadeByCodigoIbge(resposta.ibge).subscribe({
          next: (cidade) => {
            this.form.controls.estadoId.setValue(cidade.estadoId);
            this.carregarCidades(cidade.estadoId, cidade.id);
          },
          error: () => this.aviso('Município do CEP não está cadastrado.'),
        });
      },
      error: () => {
        this.consultandoCep.set(false);
        this.aviso('Não foi possível consultar o CEP.');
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

  editar(endereco: EnderecoResponse): void {
    this.editandoId.set(endereco.id);
    this.form.patchValue({
      rua: endereco.rua,
      numero: endereco.numero,
      complemento: endereco.complemento,
      bairro: endereco.bairro,
      cep: this.formatarCep(this.normalizarCep(endereco.cep)),
      estadoId: endereco.estado?.id,
      cidadeId: endereco.cidadeId,
    });
    if (endereco.estado?.id != null) this.carregarCidades(endereco.estado.id, endereco.cidadeId);
  }

  cancelar(): void {
    this.editandoId.set(null);
    this.form.reset();
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.aviso('Verifique os campos obrigatórios.');
      return;
    }
    const valor = this.form.getRawValue();
    const endereco: EnderecoRequest = {
      rua: valor.rua!,
      numero: valor.numero!,
      complemento: valor.complemento || '',
      bairro: valor.bairro!,
      cep: this.formatarCep(this.normalizarCep(valor.cep)),
      cidadeId: valor.cidadeId!,
    };
    this.salvando.set(true);
    const concluir = () => {
      this.salvando.set(false);
      this.aviso(this.editandoId() === null ? 'Endereço cadastrado.' : 'Endereço atualizado.');
      this.cancelar();
      this.carregarEnderecos();
    };
    const falhar = (erro: HttpErrorResponse) => {
      this.salvando.set(false);
      this.aviso(erro.status === 401 || erro.status === 403
        ? 'Sua sessão não tem permissão para alterar endereços.'
        : 'Não foi possível salvar o endereço.');
    };

    if (this.editandoId() === null) {
      this.service.create(endereco).subscribe({ next: concluir, error: falhar });
      return;
    }

    this.service.update(this.editandoId()!, endereco).subscribe({
      next: concluir,
      error: falhar,
    });
  }

  excluir(endereco: EnderecoResponse): void {
    this.service.delete(endereco.id).subscribe({
      next: () => { this.aviso('Endereço excluído.'); this.carregarEnderecos(); },
      error: () => this.aviso('Não foi possível excluir o endereço.'),
    });
  }

  private carregarEnderecos(): void {
    this.carregando.set(true);
    this.service.findAll().subscribe({
      next: (enderecos) => { this.enderecos.set(enderecos); this.carregando.set(false); },
      error: () => { this.carregando.set(false); this.aviso('Não foi possível carregar os endereços.'); },
    });
  }

  private carregarEstados(): void {
    this.service.findEstados().subscribe({ next: (estados) => this.estados.set(estados) });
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

  private aviso(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', { duration: 3500, horizontalPosition: 'center', verticalPosition: 'top' });
  }
}
