import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Material } from '../models/material.model';

@Injectable({
  providedIn: 'root'
})
export class MaterialService {

  private readonly apiUrl = 'http://localhost:8080/cliente/material';

  constructor(private http: HttpClient) {}

  findAll(): Observable<Material[]> {
    return this.http.get<Material[]>(this.apiUrl);
  }

}