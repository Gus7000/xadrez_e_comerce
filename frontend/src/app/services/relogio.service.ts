import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Relogio, RelogioRequest } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class RelogioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/relogio`;

  findAll(): Observable<Relogio[]> {
    return this.http.get<Relogio[]>(this.apiUrl);
  }

  findById(id: number | string): Observable<Relogio> {
    return this.http.get<Relogio>(`${this.apiUrl}/${id}`);
  }

  create(dto: RelogioRequest): Observable<Relogio> {
    return this.http.post<Relogio>(this.apiUrl, dto);
  }

  update(id: number, dto: RelogioRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
