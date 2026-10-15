import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { KitPeca, KitPecaRequest } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class KitPecaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/kit-peca`;

  findAll(): Observable<KitPeca[]> {
    return this.http.get<KitPeca[]>(this.apiUrl);
  }

  findById(id: number | string): Observable<KitPeca> {
    return this.http.get<KitPeca>(`${this.apiUrl}/${id}`);
  }

  create(dto: KitPecaRequest): Observable<KitPeca> {
    return this.http.post<KitPeca>(this.apiUrl, dto);
  }

  update(id: number, dto: KitPecaRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
