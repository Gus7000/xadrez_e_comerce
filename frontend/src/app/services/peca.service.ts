import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Peca } from '../models/peca';
import { PecaRequest } from '../models/peca-request.model';

@Injectable({
  providedIn: 'root',
})
export class PecaService {

  private readonly apiUrl = 'http://localhost:8080/admin/peca';

  constructor(private http: HttpClient) {}

  findAll(): Observable<Peca[]> {
    return this.http.get<Peca[]>(this.apiUrl);
  }

  findById(id: string): Observable<Peca> {
    return this.http.get<Peca>(`${this.apiUrl}/${id}`);
  }

  create(peca: PecaRequest): Observable<Peca> {
    return this.http.post<Peca>(this.apiUrl, peca);
  }

  update(peca: Peca): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${peca.id}`, this.toRequest(peca));
  }

  delete(peca: Peca): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${peca.id}`);
  }

  private toRequest(peca: Peca): PecaRequest {
    return {
      corId: this.getEnumIdByName(peca.cor, 'cor'),
      tipoId: this.getEnumIdByName(peca.tipo, 'tipo'),
      materialId: peca.material?.id ?? 0,
      diametroCm: peca.diametroCm,
      alturaCm: peca.alturaCm
    };
  }

  private getEnumIdByName(nome: string, tipo: 'cor' | 'tipo'): number {
    const mapa: Record<'cor' | 'tipo', Record<string, number>> = {
      cor: { preto: 1, branco: 2 },
      tipo: { rei: 1, rainha: 2, torre: 3, bispo: 4, cavalo: 5, peao: 6 }
    };

    return mapa[tipo][nome.trim().toLowerCase()] ?? 0;
  }

}
