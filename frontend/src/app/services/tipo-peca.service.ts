import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TipoPeca } from '../models/tipo-peca.model';

@Injectable({
  providedIn: 'root'
})
export class TipoPecaService {

  private readonly apiUrl = 'http://localhost:8080/cliente/tipo-peca';

  constructor(private http: HttpClient) {}

  findAll(): Observable<TipoPeca[]> {
    return this.http.get<TipoPeca[]>(this.apiUrl);
  }

}