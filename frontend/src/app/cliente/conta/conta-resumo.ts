import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { mensagemLoja } from '../../core/erro-loja';
import { FormPerfil } from './form-perfil';
import { MeService, MeuPerfil } from '../../services/me.service';
import { Aviso, Avatar, Botao, Esqueleto, TituloSecao } from '../../shared/ui';
import { problemaImagem } from '../../shared/recorte/recorte-imagem';
import { RecorteImagemService } from '../../shared/recorte/recorte-imagem.service';

type Retorno = { tipo: 'sucesso' | 'erro'; texto: string } | null;

/** "Meus dados": foto de perfil (PUT/DELETE /me/foto) e nome, CPF e telefone (PUT /me/perfil). */
@Component({
  selector: 'app-conta-resumo',
  imports: [RouterLink, MatIconModule, FormPerfil, Aviso, Avatar, Botao, Esqueleto, TituloSecao],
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
        <app-form-perfil [perfil]="perfil" (salvo)="carregar()" />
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
  `,
})
export class ContaResumo {
  protected readonly me = inject(MeService);
  private readonly recorte = inject(RecorteImagemService);

  readonly perfil = signal<MeuPerfil | null>(null);
  readonly erro = signal(false);
  readonly enviandoFoto = signal(false);
  readonly retornoFoto = signal<Retorno>(null);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.erro.set(false);
    this.me.perfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
      },
      error: () => this.erro.set(true),
    });
  }

  selecionarFoto(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = '';
    if (!arquivo) return;
    const problema = problemaImagem(arquivo);
    if (problema === 'tipo') {
      this.retornoFoto.set({ tipo: 'erro', texto: 'Formato não aceito. Use JPG, PNG ou WebP.' });
      return;
    }
    if (problema === 'tamanho') {
      this.retornoFoto.set({ tipo: 'erro', texto: 'Arquivo muito grande. Escolha uma imagem de até 20 MB.' });
      return;
    }
    this.retornoFoto.set(null);
    // recorte 1:1 antes de enviar; Cancelar não envia nada
    this.recorte.abrir(arquivo, 'perfil', { tema: 'loja' }).subscribe((resultado) => {
      if (resultado) this.enviarFoto(resultado.arquivo);
    });
  }

  private enviarFoto(arquivo: File): void {
    this.enviandoFoto.set(true);
    this.retornoFoto.set(null);
    this.me.enviarFoto(arquivo).subscribe({
      next: () => { this.enviandoFoto.set(false); this.retornoFoto.set({ tipo: 'sucesso', texto: 'Foto atualizada.' }); },
      error: (e: HttpErrorResponse) => {
        this.enviandoFoto.set(false);
        this.retornoFoto.set({ tipo: 'erro', texto: e.status === 413 ? 'Arquivo muito grande.' : (mensagemLoja(e, 'Não foi possível atualizar a foto agora.') ?? 'Não foi possível atualizar a foto agora.') });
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
        this.retornoFoto.set({ tipo: 'erro', texto: (mensagemLoja(e, 'Não foi possível remover a foto agora.') ?? 'Não foi possível remover a foto agora.') });
      },
    });
  }
}
