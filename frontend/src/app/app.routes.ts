import { Routes } from '@angular/router';
import { FabricanteList } from './components/fabricantes/fabricante-list/fabricante-list';
import { FabricanteForm } from './components/fabricantes/fabricante-form/fabricante-form';
import { PecaForm } from './components/peca/peca-form/peca-form';
import { PecaList } from './components/peca/peca-list/peca-list';
import { EnderecoForm } from './components/enderecos/endereco-form/endereco-form';
import { fabricanteResolver } from './resolvers/fabricante-resolver';
import { pecaResolver } from './resolvers/peca-resolver';

export const routes: Routes = [
  { path: '', redirectTo: 'fabricantes', pathMatch: 'full' },
  { path: 'fabricantes', component: FabricanteList, title: 'Lista de Fabricantes' },
  { path: 'fabricantes/new', component: FabricanteForm, title: 'Novo Fabricante' },
  { path: 'fabricantes/edit/:id', component: FabricanteForm, title: 'Editar Fabricante',
    resolve: { fabricante: fabricanteResolver } },
  { path: 'pecas', component: PecaList, title: 'Lista de Peças' },
  { path: 'pecas/new', component: PecaForm, title: 'Nova Peça' },
  { path: 'pecas/edit/:id', component: PecaForm, title: 'Editar Peça',
    resolve: { peca: pecaResolver } },
  { path: 'enderecos', component: EnderecoForm, title: 'Meus Endereços' },
];
