import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Cidade, EnderecoRequest, EnderecoResponse, Estado } from '../../models/endereco.model';
import { EnderecoService } from '../../services/endereco.service';
import { Botao, Esqueleto, Estado as EstadoVazio, Migalhas, TituloSecao } from '../../shared/ui';

@Component({
  selector: 'app-enderecos-cliente',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Botao, Esqueleto, EstadoVazio, Migalhas, TituloSecao, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatSnackBarModule, MatProgressBarModule],
  template: `
    <section class="pagina">
      <gb-migalhas [itens]="[{ rotulo: 'Minha conta', link: '/conta' }, { rotulo: 'Endereços' }]" />
      <gb-titulo-secao nivel="h1" tamanho="h2" rotulo="Sua conta">Endereços</gb-titulo-secao>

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
              @if (editandoId() !== null) { <button gbBotao variante="texto" type="button" (click)="cancelar()">Cancelar edição</button> }
              <button gbBotao type="submit" [carregando]="salvando()">Salvar endereço</button>
            </div>
          </form>
        </article>

        <article class="painel lista">
          <h2>Endereços cadastrados</h2>
          @if (carregando()) {
            <div role="status" aria-label="Carregando endereços"><gb-esqueleto altura="4em" /><gb-esqueleto altura="4em" /></div>
          } @else if (!enderecos().length) {
            <gb-estado icone="location_off" titulo="Nenhum endereço ainda." texto="Cadastre um endereço para receber seus pedidos." />
          } @else {
            @for (endereco of enderecos(); track endereco.id) {
              <div class="endereco">
                <div>
                  <strong>{{ endereco.rua }}, {{ endereco.numero }}</strong>
                  <span>{{ endereco.bairro }} · {{ endereco.cidade }} - {{ endereco.estado?.uf }} · {{ endereco.cep }}</span>
                  @if (endereco.complemento) { <small>{{ endereco.complemento }}</small> }
                </div>
                <div class="acoes-item">
                  <button gbBotao variante="texto" somenteIcone type="button" [attr.aria-label]="'Editar ' + endereco.rua + ', ' + endereco.numero" (click)="editar(endereco)"><mat-icon>edit</mat-icon></button>
                  <button gbBotao variante="texto" somenteIcone type="button" class="excluir" [attr.aria-label]="'Excluir ' + endereco.rua + ', ' + endereco.numero" (click)="excluir(endereco)"><mat-icon>delete_outline</mat-icon></button>
                </div>
              </div>
            }
          }
        </article>
      </div>
    </section>
  `,
  styles: `
    .pagina { display: grid; gap: var(--gb-esp-5); }
    .conteudo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(280px, .85fr); gap: var(--gb-esp-6); align-items: start; }
    .painel { padding: var(--gb-esp-5); background: var(--gb-cor-superficie); border-radius: var(--gb-raio-2); }
    h2 { margin: 0 0 var(--gb-esp-4); font: 400 var(--gb-fs-h3) / 1.25 var(--gb-fonte-serifa); }
    form { display: grid; gap: var(--gb-esp-1); padding-top: var(--gb-esp-3); }
    mat-form-field { width: 100%; }
    .duas-colunas { display: grid; grid-template-columns: minmax(0, 1fr) 180px; gap: var(--gb-esp-3); }
    .numero { min-width: 0; }
    .cep { max-width: 220px; }
    .cep-linha { display: flex; align-items: flex-start; gap: var(--gb-esp-3); margin-bottom: var(--gb-esp-4); }
    .buscar-cep { margin-top: 4px; }
    .acoes { display: flex; justify-content: flex-end; align-items: center; gap: var(--gb-esp-2); }
    .endereco { display: flex; justify-content: space-between; gap: var(--gb-esp-3); padding-block: var(--gb-esp-4); border-bottom: 1px solid var(--gb-cor-linha); }
    .endereco:last-child { border-bottom: 0; }
    .endereco div:first-child { display: grid; gap: var(--gb-esp-1); min-width: 0; }
    .endereco span, .endereco small { color: var(--gb-cor-texto-2); font-size: var(--gb-fs-pequeno); }
    .acoes-item { display: flex; flex-shrink: 0; }
    .excluir { color: var(--gb-cor-erro); }
    [role=status] { display: grid; gap: var(--gb-esp-3); }
    @media (max-width: 1100px) { .conteudo { grid-template-columns: 1fr; } }
    @media (max-width: 600px) { .duas-colunas { grid-template-columns: 1fr; } .cep-linha { flex-direction: column; align-items: stretch; } .cep { max-width: none; } }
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
