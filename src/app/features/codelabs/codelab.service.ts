import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Codelab, CreateCodelabRequest } from './codelab.model';

export const CODELABS_URL = '/api/codelabs';

@Injectable({ providedIn: 'root' })
export class CodelabService {
  private readonly http = inject(HttpClient);

  createCodelab(request: CreateCodelabRequest): Observable<Codelab> {
    return this.http.post<Codelab>(CODELABS_URL, request);
  }
}
