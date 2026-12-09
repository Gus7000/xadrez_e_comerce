import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { mensagemLoja } from '../../core/erro-loja';
import { EnderecoResponse } from '../../models/endereco.model';
import { EnderecoService } from '../../services/endereco.service';
import { Aviso, Botao, Esqueleto, Estado as EstadoVazio, Migalhas, TituloSecao } from '../../shared/ui';
import { FormEndereco } from './form-endereco';

@Component({
  selector: 'app-enderecos-cliente',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, Aviso, Botao, Esqueleto, EstadoVazio, Migalhas, TituloSecao, FormEndereco],
  template: `
    <section class="pagina">
      <gb-migalhas [itens]="[{ rotulo: 'Minha conta', link: '/conta' }, { rotulo: 'Endereços' }]" />
      <gb-titulo-secao nivel="h1" tamanho="h2" rotulo="Sua conta">Endereços</gb-titulo-secao>

      <div class="conteudo">
        <article class="painel formulario">
          <h2>{{ editando() === null ? 'Novo endereço' : 'Editar endereço' }}</h2>
          <app-form-endereco [endereco]="editando()" [cancelavel]="editando() !== null" (salvo)="aoSalvar()" (cancelado)="editando.set(null)" />
        </article>

        <article class="painel lista">
          <h2>Endereços cadastrados</h2>
          @if (retorno(); as r) { <gb-aviso [tipo]="r.tipo">{{ r.texto }}</gb-aviso> }
          @if (erro()) {
            <gb-estado tipo="erro" icone="cloud_off" titulo="Não foi possível carregar seus endereços.">
              <button gbBotao variante="secundario" type="button" (click)="carregarEnderecos()">Tentar de novo</button>
            </gb-estado>
          } @else if (carregando()) {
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
    .conteudo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(17.5rem, .85fr); gap: var(--gb-esp-6); align-items: start; }
    .painel { padding: var(--gb-esp-5); background: var(--gb-cor-superficie); border-radius: var(--gb-raio-2); }
    h2 { margin: 0 0 var(--gb-esp-4); font: 400 var(--gb-fs-h3) / 1.25 var(--gb-fonte-serifa); }
    .endereco { display: flex; justify-content: space-between; gap: var(--gb-esp-3); padding-block: var(--gb-esp-4); border-bottom: 1px solid var(--gb-cor-linha); }
    .endereco:last-child { border-bottom: 0; }
    .endereco div:first-child { display: grid; gap: var(--gb-esp-1); min-width: 0; }
    .endereco span, .endereco small { color: var(--gb-cor-texto-2); font-size: var(--gb-fs-pequeno); }
    .acoes-item { display: flex; flex-shrink: 0; }
    .excluir { color: var(--gb-cor-erro); }
    [role=status] { display: grid; gap: var(--gb-esp-3); }
    @media (max-width: 1100px) { .conteudo { grid-template-columns: 1fr; } }
  `,
})
export class EnderecosCliente {
  private readonly service = inject(EnderecoService);

  readonly enderecos = signal<EnderecoResponse[]>([]);
  readonly editando = signal<EnderecoResponse | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal(false);
  readonly retorno = signal<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);

  constructor() {
    this.carregarEnderecos();
  }

  editar(endereco: EnderecoResponse): void {
    this.retorno.set(null);
    this.editando.set(endereco);
  }

  aoSalvar(): void {
    this.retorno.set({ tipo: 'sucesso', texto: this.editando() ? 'Endereço atualizado.' : 'Endereço cadastrado.' });
    this.editando.set(null);
    this.carregarEnderecos();
  }

  excluir(endereco: EnderecoResponse): void {
    this.retorno.set(null);
    this.service.delete(endereco.id).subscribe({
      next: () => { this.retorno.set({ tipo: 'sucesso', texto: 'Endereço excluído.' }); this.carregarEnderecos(); },
      error: (e: HttpErrorResponse) =>
        this.retorno.set({ tipo: 'erro', texto: mensagemLoja(e, 'Não foi possível excluir o endereço agora.') ?? 'Não foi possível excluir o endereço agora.' }),
    });
  }

  carregarEnderecos(): void {
    this.carregando.set(true);
    this.erro.set(false);
    this.service.findAll().subscribe({
      next: (enderecos) => { this.enderecos.set(enderecos); this.carregando.set(false); },
      error: () => { this.carregando.set(false); this.erro.set(true); },
    });
  }
}
