import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Tabuleiro, TabuleiroRequest } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class TabuleiroService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/tabuleiro`;

  findAll(): Observable<Tabuleiro[]> {
    return this.http.get<Tabuleiro[]>(this.apiUrl);
  }

  findById(id: number | string): Observable<Tabuleiro> {
    return this.http.get<Tabuleiro>(`${this.apiUrl}/${id}`);
  }

  create(dto: TabuleiroRequest): Observable<Tabuleiro> {
    return this.http.post<Tabuleiro>(this.apiUrl, dto);
  }

  update(id: number, dto: TabuleiroRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
