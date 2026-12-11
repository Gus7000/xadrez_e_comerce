import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_URL } from '../core/api';
import { Observable, map } from 'rxjs';
import { Fabricante } from '../models/fabricante.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({
  providedIn: 'root'
})
export class FabricanteService {

  private readonly apiUrl = `${API_URL}/admin/fabricante`;

  constructor(private http: HttpClient) {}

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<Fabricante>> {
    return this.http.get<PageResponse<Fabricante>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<Fabricante[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: string): Observable<Fabricante> {
    return this.http.get<Fabricante>(`${this.apiUrl}/${id}`);
  }

  create(fabricante: Fabricante): Observable<Fabricante> {
    return this.http.post<Fabricante>(this.apiUrl, this.toRequest(fabricante));
  }

  update(fabricante: Fabricante): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${fabricante.id}`, this.toRequest(fabricante));
  }

  delete(fabricante: Fabricante): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${fabricante.id}`);
  }

  // O DTO do backend aceita apenas nome, cnpj e telefone (sem id).
  private toRequest(fabricante: Fabricante) {
    const { id, ...dados } = fabricante;
    return dados;
  }

}
