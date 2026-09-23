import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Concession,
  MeterHistory,
  OwnerDashboard,
  Submeter,
  Tenant,
  TenantDashboard,
} from '../models/models';

const apiUrl = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private readonly http: HttpClient) {}

  ownerDashboard(): Observable<OwnerDashboard> {
    return this.http.get<OwnerDashboard>(`${apiUrl}/dashboard/proprietaire`);
  }

  tenantDashboard(): Observable<TenantDashboard> {
    return this.http.get<TenantDashboard>(`${apiUrl}/dashboard/locataire`);
  }

  concessions(): Observable<{ concessions: Concession[] }> {
    return this.http.get<{ concessions: Concession[] }>(`${apiUrl}/concessions`);
  }

  createConcession(value: { nom: string; adresse: string; prixKwh: number }): Observable<{ concession: Concession }> {
    return this.http.post<{ concession: Concession }>(`${apiUrl}/concessions`, value);
  }

  updateConcession(id: string, value: { nom: string; adresse: string; prixKwh: number }): Observable<{ concession: Concession }> {
    return this.http.patch<{ concession: Concession }>(`${apiUrl}/concessions/${id}`, value);
  }

  deleteConcession(id: string): Observable<void> {
    return this.http.delete<void>(`${apiUrl}/concessions/${id}`);
  }

  tenants(): Observable<{ locataires: Tenant[] }> {
    return this.http.get<{ locataires: Tenant[] }>(`${apiUrl}/users/locataires`);
  }

  meters(concessionId?: string): Observable<{ sousCompteurs: Submeter[] }> {
    const params = concessionId ? new HttpParams().set('concessionId', concessionId) : undefined;
    return this.http.get<{ sousCompteurs: Submeter[] }>(`${apiUrl}/sous-compteurs`, { params });
  }

  meter(id: string): Observable<{ sousCompteur: Submeter }> {
    return this.http.get<{ sousCompteur: Submeter }>(`${apiUrl}/sous-compteurs/${id}`);
  }

  createMeter(value: { concessionId: string; locataireId: string; numeroCompteur: string; nomIdentifiant: string }): Observable<{ sousCompteur: Submeter }> {
    return this.http.post<{ sousCompteur: Submeter }>(`${apiUrl}/sous-compteurs`, value);
  }

  deleteMeter(id: string): Observable<void> {
    return this.http.delete<void>(`${apiUrl}/sous-compteurs/${id}`);
  }

  history(id: string): Observable<MeterHistory> {
    return this.http.get<MeterHistory>(`${apiUrl}/sous-compteurs/${id}/historique`);
  }

  createReading(meterId: string, indexValue: number, photo?: File): Observable<unknown> {
    const payload = new FormData();
    payload.append('sousCompteurId', meterId);
    payload.append('indexValeur', indexValue.toString());
    payload.append('dateReleve', new Date().toISOString());
    if (photo) payload.append('photo', photo, photo.name);
    return this.http.post(`${apiUrl}/releves`, payload);
  }

  setInvoiceStatus(invoiceId: string, paid: boolean): Observable<unknown> {
    return this.http.patch(`${apiUrl}/factures/${invoiceId}/statut`, { statut: paid ? 'paye' : 'en_attente' });
  }
}

export function apiErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'error' in error) {
    const body = (error as { error?: { message?: unknown } }).error;
    if (typeof body?.message === 'string') return body.message;
  }
  return 'Une erreur est survenue. Veuillez réessayer.';
}
