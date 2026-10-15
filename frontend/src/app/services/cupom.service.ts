import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Cupom, CupomRequest } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class CupomService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/cupom`;

  findAll(): Observable<Cupom[]> {
    return this.http.get<Cupom[]>(this.apiUrl);
  }

  findById(id: number | string): Observable<Cupom> {
    return this.http.get<Cupom>(`${this.apiUrl}/${id}`);
  }

  create(dto: CupomRequest): Observable<Cupom> {
    return this.http.post<Cupom>(this.apiUrl, dto);
  }

  update(id: number, dto: CupomRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
