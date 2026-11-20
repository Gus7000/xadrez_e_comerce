import { HttpParams } from '@angular/common/http';

// Tamanho usado por findTodos(): quem precisa da lista inteira (KPIs, kanban, selects dos formulários)
export const PAGE_SIZE_TODOS = 1000;

// Parâmetros do padrão PageResponse do backend: page, pageSize e busca opcional "q"
export function paramsPagina(page: number, pageSize: number, q?: string): HttpParams {
  let params = new HttpParams().set('page', page).set('pageSize', pageSize);
  if (q?.trim()) {
    params = params.set('q', q.trim());
  }
  return params;
}
