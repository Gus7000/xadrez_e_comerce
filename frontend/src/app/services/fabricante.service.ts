import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Fabricante } from '../models/fabricante.model';

@Injectable({
  providedIn: 'root'
})
export class FabricanteService {

  private readonly apiUrl = 'http://localhost:8080/admin/fabricante';

  constructor(private http: HttpClient) {}

  findAll(): Observable<Fabricante[]> {
    return this.http.get<Fabricante[]>(this.apiUrl);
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
