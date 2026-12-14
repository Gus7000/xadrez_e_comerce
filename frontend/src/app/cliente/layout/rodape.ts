import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CONTATO_LOJA, linkContato } from '../../core/loja.config';
import { AuthService } from '../../services/auth.service';
import { Logo } from '../../shared/logo/logo';
import { SECOES } from './secoes';

/**
 * Rodapé da loja. Só informa o que é verdade no projeto:
 *  - formas de pagamento = as que POST /me/pedidos/{id}/pagamento aceita (pagamento simulado);
 *  - frete calculado pela API no pedido (não há tabela de frete por CEP).
 * Atendimento e redes sociais ainda não existem: ficam como placeholders marcados com TODO.
 */
@Component({
  selector: 'gb-rodape',
  imports: [RouterLink, MatIconModule, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="rodape">
      <div class="selos gb-conteudo">
        <div class="selo">
          <mat-icon aria-hidden="true">payments</mat-icon>
          <div><p class="gb-rotulo">Pagamento</p><p>Pix, boleto, cartão de crédito ou débito.</p></div>
        </div>
        <div class="selo">
          <mat-icon aria-hidden="true">local_shipping</mat-icon>
          <div><p class="gb-rotulo">Entrega</p><p>Frete calculado na finalização do pedido.</p></div>
        </div>
        <div class="selo">
          <mat-icon aria-hidden="true">receipt_long</mat-icon>
          <div><p class="gb-rotulo">Acompanhamento</p><p>Status de cada pedido na sua conta.</p></div>
        </div>
      </div>

      <div class="colunas gb-conteudo">
        <div class="marca">
          <app-logo />
          <p>Conjuntos completos de xadrez: tabuleiro, peças e relógio escolhidos para jogar juntos.</p>
        </div>
        <nav aria-labelledby="rodape-loja">
          <p id="rodape-loja" class="gb-rotulo">A loja</p>
          <ul>
            @for (s of secoes; track s.rotulo) { <li><a [routerLink]="s.link" [queryParams]="s.params">{{ s.rotulo }}</a></li> }
          </ul>
        </nav>
        <nav aria-labelledby="rodape-conta">
          <p id="rodape-conta" class="gb-rotulo">Sua conta</p>
          <ul>
            <li><a routerLink="/conta">Minha conta</a></li>
            <li><a routerLink="/conta/pedidos">Pedidos</a></li>
            <li><a routerLink="/conta/desejos">Favoritos</a></li>
            <li><a routerLink="/conta/enderecos">Endereços</a></li>
            <li><a routerLink="/carrinho">Carrinho</a></li>
          </ul>
        </nav>
        <div>
          <p class="gb-rotulo">Atendimento</p>
          <ul>
            <li><a routerLink="/conta/pedidos">Acompanhar um pedido</a></li>
            <!-- Contato em core/loja.config.ts (TODO: valores reais). -->
            <li><a [href]="contato">{{ email }}</a></li>
            <li class="em-breve">{{ horario }}</li>
          </ul>
        </div>
        <div>
          <p class="gb-rotulo">Redes sociais</p>
          <!-- TODO(redes): trocar pelos links reais quando existirem. Sem link até lá. -->
          <ul>
            <li class="em-breve">Instagram · em breve</li>
            <li class="em-breve">YouTube · em breve</li>
          </ul>
        </div>
      </div>

      <div class="legal gb-conteudo">
        <p>© {{ ano }} Gambito Store. Pagamentos simulados.</p>
        <div class="legal-links">
          <a routerLink="/creditos">Créditos das imagens</a>
          @if (auth.isAdmin()) { <a routerLink="/admin">Painel administrativo</a> }
        </div>
      </div>
    </footer>
  `,
  styles: `
    :host { display: block; }
    .rodape { background: var(--gb-cor-madeira); color: var(--gb-cor-texto-2); font-size: var(--gb-fs-pequeno); margin-top: var(--gb-secao-y); }
    p { margin: 0; }
    .gb-rotulo { color: var(--gb-cor-acento); margin-bottom: var(--gb-esp-3); }
    .selos { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--gb-calha); padding-block: var(--gb-esp-6);
      border-bottom: 1px solid color-mix(in srgb, var(--gb-cor-acento) 25%, transparent); }
    .selo { display: flex; gap: var(--gb-esp-3); align-items: flex-start; }
    .selo .gb-rotulo { margin-bottom: 2px; }
    .selo .mat-icon { flex: none; color: var(--gb-cor-acento); }
    .colunas { display: grid; grid-template-columns: 1.6fr repeat(4, 1fr); gap: var(--gb-esp-6) var(--gb-calha); padding-block: var(--gb-esp-8); }
    .marca app-logo { font-size: 30px; color: var(--gb-cor-acento); margin-bottom: var(--gb-esp-4); }
    .marca p { max-width: 32ch; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--gb-esp-1); }
    a { display: inline-block; padding-block: 6px; color: var(--gb-cor-texto); text-decoration: none; }
    a:hover { color: var(--gb-cor-acento); }
    .em-breve { padding-block: 6px; color: var(--gb-cor-texto-2); }
    .legal { display: flex; justify-content: space-between; align-items: center; gap: var(--gb-esp-4); flex-wrap: wrap; padding-block: var(--gb-esp-5);
      border-top: 1px solid color-mix(in srgb, var(--gb-cor-acento) 25%, transparent); }
    .legal-links { display: flex; flex-wrap: wrap; gap: var(--gb-esp-5); }
    @media (max-width: 1023px) { .colunas { grid-template-columns: repeat(2, 1fr); } .marca { grid-column: 1 / -1; } }
    @media (max-width: 767px) { .selos { grid-template-columns: 1fr; } }
    /* Texto ampliado (painel de acessibilidade): palavra longa (e-mail) quebra; no celular, uma coluna. */
    :host-context(html[data-texto]) .rodape { overflow-wrap: anywhere; }
    :host-context(html[data-texto]) .colunas { grid-template-columns: minmax(0, 1.6fr) repeat(4, minmax(0, 1fr)); }
    @media (max-width: 1023px) { :host-context(html[data-texto]) .colunas { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 767px) { :host-context(html[data-texto]) .colunas { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class Rodape {
  protected readonly auth = inject(AuthService);
  protected readonly secoes = SECOES;
  protected readonly ano = new Date().getFullYear();
  protected readonly email = CONTATO_LOJA.email;
  protected readonly horario = CONTATO_LOJA.horario;
  protected readonly contato = linkContato();
}
