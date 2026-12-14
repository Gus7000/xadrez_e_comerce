import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_URL } from '../core/api';
import { Observable } from 'rxjs';
import { Material } from '../models/material.model';

@Injectable({
  providedIn: 'root'
})
export class MaterialService {

  private readonly apiUrl = `${API_URL}/cliente/material`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<Material[]> {
    return this.http.get<Material[]>(this.apiUrl);
  }

}