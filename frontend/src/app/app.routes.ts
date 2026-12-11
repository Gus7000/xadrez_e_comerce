import { Routes } from '@angular/router';
import { fabricanteResolver } from './resolvers/fabricante-resolver';
import { pecaResolver } from './resolvers/peca-resolver';
import { AdminLayout } from './admin/layout/admin-layout';
import { SecaoAbas } from './admin/shared/secao-abas';
import { adminGuard } from './core/admin.guard';
import { carrinhoComItensGuard } from './cliente/checkout/checkout.guard';
import { clienteGuard } from './core/cliente.guard';
import { devGuard } from './core/dev.guard';

// Telas carregadas sob demanda (loadComponent) para manter o bundle inicial pequeno.
export const routes: Routes = [
  { path: '', redirectTo: 'catalogo', pathMatch: 'full' },

  {
    path: '',
    loadComponent: () => import('./cliente/cliente-layout').then((m) => m.ClienteLayout),
    children: [
      { path: 'acesso', loadComponent: () => import('./components/acesso/acesso').then((m) => m.Acesso), title: 'Escolha de acesso | Gambito' },
      { path: 'catalogo', loadComponent: () => import('./cliente/catalogo/catalogo').then((m) => m.Catalogo), title: 'Catálogo | Gambito' },
      { path: 'catalogo/:id', loadComponent: () => import('./cliente/catalogo/conjunto-detalhe').then((m) => m.ConjuntoDetalhe), title: 'Conjunto | Gambito' },
      // Carrinho no navegador (localStorage); não exige login.
      { path: 'carrinho', loadComponent: () => import('./cliente/carrinho/carrinho').then((m) => m.Carrinho), title: 'Carrinho | Gambito' },
      // Atribuição das fotos (licenças CC BY); link no rodapé.
      { path: 'creditos', loadComponent: () => import('./cliente/creditos/creditos').then((m) => m.Creditos), title: 'Créditos das imagens | Gambito' },
      // Visitante vai para o login e volta para cá (clienteGuard guarda a URL); carrinho vazio volta para /carrinho.
      { path: 'checkout', canActivate: [clienteGuard, carrinhoComItensGuard],
        loadComponent: () => import('./cliente/checkout/checkout').then((m) => m.Checkout), title: 'Finalizar compra | Gambito' },
      {
        path: 'conta',
        canActivate: [clienteGuard],
        children: [
          { path: '', loadComponent: () => import('./cliente/conta/conta').then((m) => m.Conta),
            children: [
              { path: '', loadComponent: () => import('./cliente/conta/conta-resumo').then((m) => m.ContaResumo), title: 'Minha conta | Gambito' },
              { path: 'enderecos', loadComponent: () => import('./cliente/conta/enderecos-cliente').then((m) => m.EnderecosCliente), title: 'Meus endereços | Gambito' },
              { path: 'pedidos', loadComponent: () => import('./cliente/conta/pedidos-cliente').then((m) => m.PedidosCliente), title: 'Meus pedidos | Gambito' },
              { path: 'pedidos/:id', loadComponent: () => import('./cliente/conta/pedido-detalhe').then((m) => m.PedidoDetalhe), title: 'Pedido | Gambito' },
              { path: 'desejos', loadComponent: () => import('./cliente/conta/desejos-cliente').then((m) => m.DesejosCliente), title: 'Lista de desejos | Gambito' },
            ],
          },
        ],
      },
    ],
  },

  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [adminGuard],
    data: { breadcrumb: 'Admin' },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./admin/dashboard/dashboard').then((m) => m.Dashboard), title: 'Dashboard | Gambito', data: { breadcrumb: 'Dashboard' } },

      // Conjunto = JogoXadrez (único produto vendável)
      { path: 'conjuntos', loadComponent: () => import('./admin/produtos/conjunto-list').then((m) => m.ConjuntoList), title: 'Conjuntos | Gambito', data: { breadcrumb: 'Conjuntos' } },
      { path: 'conjuntos/new', loadComponent: () => import('./admin/produtos/conjunto-form').then((m) => m.ConjuntoForm), title: 'Montagem de conjunto | Gambito', data: { breadcrumb: 'Montagem de conjunto' } },
      { path: 'conjuntos/edit/:id', loadComponent: () => import('./admin/produtos/conjunto-form').then((m) => m.ConjuntoForm), title: 'Editar conjunto | Gambito', data: { breadcrumb: 'Editar conjunto' } },

      // Componentes: não são vendidos separadamente
      {
        path: 'componentes',
        component: SecaoAbas,
        data: {
          breadcrumb: 'Componentes',
          titulo: 'Componentes',
          subtitulo: 'Componentes são usados para montar conjuntos e não são vendidos separadamente.',
          abas: [
            { rota: 'pecas', rotulo: 'Peças' },
            { rota: 'kits', rotulo: 'Kits de peças' },
            { rota: 'tabuleiros', rotulo: 'Tabuleiros' },
            { rota: 'relogios', rotulo: 'Relógios' },
          ],
        },
        children: [
          { path: '', redirectTo: 'pecas', pathMatch: 'full' },
          { path: 'pecas', loadComponent: () => import('./components/peca/peca-list/peca-list').then((m) => m.PecaList), title: 'Peças | Gambito', data: { breadcrumb: 'Peças' } },
          { path: 'pecas/new', loadComponent: () => import('./components/peca/peca-form/peca-form').then((m) => m.PecaForm), title: 'Nova peça | Gambito', data: { breadcrumb: 'Nova peça' } },
          { path: 'pecas/edit/:id', loadComponent: () => import('./components/peca/peca-form/peca-form').then((m) => m.PecaForm), title: 'Editar peça | Gambito', data: { breadcrumb: 'Editar peça' },
            resolve: { peca: pecaResolver } },
          { path: 'kits', loadComponent: () => import('./admin/componentes/kit-list').then((m) => m.KitList), title: 'Kits | Gambito', data: { breadcrumb: 'Kits de peças' } },
          { path: 'kits/new', loadComponent: () => import('./admin/componentes/kit-form').then((m) => m.KitForm), title: 'Novo kit | Gambito', data: { breadcrumb: 'Novo kit' } },
          { path: 'kits/edit/:id', loadComponent: () => import('./admin/componentes/kit-form').then((m) => m.KitForm), title: 'Editar kit | Gambito', data: { breadcrumb: 'Editar kit' } },
          { path: 'tabuleiros', loadComponent: () => import('./admin/componentes/tabuleiro-list').then((m) => m.TabuleiroList), title: 'Tabuleiros | Gambito', data: { breadcrumb: 'Tabuleiros' } },
          { path: 'tabuleiros/new', loadComponent: () => import('./admin/componentes/tabuleiro-form').then((m) => m.TabuleiroForm), title: 'Novo tabuleiro | Gambito', data: { breadcrumb: 'Novo tabuleiro' } },
          { path: 'tabuleiros/edit/:id', loadComponent: () => import('./admin/componentes/tabuleiro-form').then((m) => m.TabuleiroForm), title: 'Editar tabuleiro | Gambito', data: { breadcrumb: 'Editar tabuleiro' } },
          { path: 'relogios', loadComponent: () => import('./admin/componentes/relogio-list').then((m) => m.RelogioList), title: 'Relógios | Gambito', data: { breadcrumb: 'Relógios' } },
          { path: 'relogios/new', loadComponent: () => import('./admin/componentes/relogio-form').then((m) => m.RelogioForm), title: 'Novo relógio | Gambito', data: { breadcrumb: 'Novo relógio' } },
          { path: 'relogios/edit/:id', loadComponent: () => import('./admin/componentes/relogio-form').then((m) => m.RelogioForm), title: 'Editar relógio | Gambito', data: { breadcrumb: 'Editar relógio' } },
        ],
      },

      { path: 'pedidos', loadComponent: () => import('./admin/pedidos/pedido-board').then((m) => m.PedidoBoard), title: 'Pedidos | Gambito', data: { breadcrumb: 'Pedidos' } },
      { path: 'cupons', loadComponent: () => import('./admin/cupons/cupom-list').then((m) => m.CupomList), title: 'Cupons | Gambito', data: { breadcrumb: 'Cupons' } },
      { path: 'avaliacoes', loadComponent: () => import('./admin/avaliacoes/avaliacao-list').then((m) => m.AvaliacaoList), title: 'Avaliações | Gambito', data: { breadcrumb: 'Avaliações' } },
      { path: 'usuarios', loadComponent: () => import('./admin/usuarios/usuario-list').then((m) => m.UsuarioList), title: 'Usuários | Gambito', data: { breadcrumb: 'Usuários' } },

      {
        path: 'auxiliares',
        component: SecaoAbas,
        data: {
          breadcrumb: 'Cadastros auxiliares',
          titulo: 'Cadastros auxiliares',
          abas: [
            { rota: 'fabricantes', rotulo: 'Fabricantes' },
            { rota: 'materiais', rotulo: 'Materiais' },
            { rota: 'dominios', rotulo: 'Tipos, cores e mecanismos' },
          ],
        },
        children: [
          { path: '', redirectTo: 'fabricantes', pathMatch: 'full' },
          { path: 'fabricantes', loadComponent: () => import('./components/fabricantes/fabricante-list/fabricante-list').then((m) => m.FabricanteList), title: 'Fabricantes | Gambito', data: { breadcrumb: 'Fabricantes' } },
          { path: 'fabricantes/new', loadComponent: () => import('./components/fabricantes/fabricante-form/fabricante-form').then((m) => m.FabricanteForm), title: 'Novo fabricante | Gambito', data: { breadcrumb: 'Novo fabricante' } },
          { path: 'fabricantes/edit/:id', loadComponent: () => import('./components/fabricantes/fabricante-form/fabricante-form').then((m) => m.FabricanteForm), title: 'Editar fabricante | Gambito', data: { breadcrumb: 'Editar fabricante' },
            resolve: { fabricante: fabricanteResolver } },
          { path: 'materiais', loadComponent: () => import('./admin/auxiliares/material-list').then((m) => m.MaterialList), title: 'Materiais | Gambito', data: { breadcrumb: 'Materiais' } },
          { path: 'dominios', loadComponent: () => import('./admin/auxiliares/dominio-list').then((m) => m.DominioList), title: 'Domínios | Gambito', data: { breadcrumb: 'Tipos, cores e mecanismos' } },
        ],
      },
    ],
  },

  // Rotas antigas (Trabalhos 02/03) redirecionam para dentro do painel
  { path: 'fabricantes', redirectTo: 'admin/auxiliares/fabricantes', pathMatch: 'full' },
  { path: 'pecas', redirectTo: 'admin/componentes/pecas', pathMatch: 'full' },

  // Tela do cliente (Trabalho 04 - ViaCEP), fora do painel admin
  { path: 'enderecos', redirectTo: 'conta/enderecos', pathMatch: 'full' },

  // Vitrine do padrão de design (frontend/DESIGN.md). Só existe em desenvolvimento.
  { path: 'estilo', canMatch: [devGuard], loadComponent: () => import('./dev/estilo').then((m) => m.Estilo), title: 'Padrão de design | Gambito' },

  // 404 da loja, dentro da casca do cliente. Fica num wildcard próprio no fim: um '**' dentro
  // da rota '' da loja capturaria também /admin.
  {
    path: '**',
    loadComponent: () => import('./cliente/cliente-layout').then((m) => m.ClienteLayout),
    children: [
      { path: '', loadComponent: () => import('./cliente/nao-encontrado').then((m) => m.NaoEncontrado), title: 'Página não encontrada | Gambito' },
    ],
  },
];
