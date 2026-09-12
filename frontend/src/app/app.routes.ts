import { Routes } from '@angular/router';
import { FabricanteList } from './components/fabricantes/fabricante-list/fabricante-list';
import { FabricanteForm } from './components/fabricantes/fabricante-form/fabricante-form';
import { fabricanteResolver } from './resolvers/fabricante-resolver';

export const routes: Routes = [
  { path: '', redirectTo: 'fabricantes', pathMatch: 'full' },
  { path: 'fabricantes', component: FabricanteList, title: 'Lista de Fabricantes' },
  { path: 'fabricantes/new', component: FabricanteForm, title: 'Novo Fabricante' },
  { path: 'fabricantes/edit/:id', component: FabricanteForm, title: 'Editar Fabricante',
    resolve: { fabricante: fabricanteResolver } },
];
