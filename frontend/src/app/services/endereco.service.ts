import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_URL } from '../core/api';
import { Observable } from 'rxjs';
import {
  Cidade,
  EnderecoRequest,
  EnderecoResponse,
  Estado,
  ViaCepResponse
} from '../models/endereco.model';

@Injectable({
  providedIn: 'root'
})
export class EnderecoService {

  private readonly apiUrl = API_URL;

  constructor(private http: HttpClient) {}

  consultarCep(cep: string): Observable<ViaCepResponse> {
    return this.http.get<ViaCepResponse>(`${this.apiUrl}/ceps/${cep.replace(/\D/g, '')}`);
  }

  findCidadeByCodigoIbge(codigoIbge: string): Observable<Cidade> {
    return this.http.get<Cidade>(`${this.apiUrl}/cliente/cidade/codigo-ibge/${codigoIbge}`);
  }

  findEstados(): Observable<Estado[]> {
    return this.http.get<Estado[]>(`${this.apiUrl}/cliente/estado`);
  }

  findCidadesByEstado(estadoId: number): Observable<Cidade[]> {
    return this.http.get<Cidade[]>(`${this.apiUrl}/cliente/cidade/estado/${estadoId}`);
  }

  findAll(): Observable<EnderecoResponse[]> {
    return this.http.get<EnderecoResponse[]>(`${this.apiUrl}/me/enderecos`);
  }

  create(endereco: EnderecoRequest): Observable<EnderecoResponse> {
    return this.http.post<EnderecoResponse>(`${this.apiUrl}/me/enderecos`, endereco);
  }

  update(id: number, endereco: EnderecoRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/me/enderecos/${id}`, endereco);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/me/enderecos/${id}`);
  }
}
