import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { JogoXadrez, JogoXadrezRequest } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class JogoXadrezService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/jogo-xadrez`;

  findAll(): Observable<JogoXadrez[]> {
    return this.http.get<JogoXadrez[]>(this.apiUrl);
  }

  findById(id: number | string): Observable<JogoXadrez> {
    return this.http.get<JogoXadrez>(`${this.apiUrl}/${id}`);
  }

  create(dto: JogoXadrezRequest): Observable<JogoXadrez> {
    return this.http.post<JogoXadrez>(this.apiUrl, dto);
  }

  update(id: number, dto: JogoXadrezRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
