import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ApiService, apiErrorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { MeterHistory, ReadingHistoryItem } from '../models/models';

@Component({
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    <main class="page-shell">
      <a class="back-link" [routerLink]="backLink()">← Retour</a>
      @if (history(); as data) {
        <section class="page-heading history-heading"><div><p class="eyebrow">HISTORIQUE DÉTAILLÉ</p><h1>{{ data.sousCompteur.nom_identifiant }}</h1><p>{{ data.sousCompteur.numero_compteur }} · {{ data.sousCompteur.concession_nom }}</p></div>@if (canManage()) { <a class="button primary" [routerLink]="['/releves/nouveau', meterId]">+ Saisir un relevé</a> }</section>
        @if (error()) { <div class="error-panel">{{ error() }}</div> }
        <section class="history-table">
          <div class="table-header"><span>Date</span><span>Index</span><span>Consommation</span><span>Prix unitaire</span><span>Montant dû</span><span>État</span></div>
          @for (item of data.historique; track item.id) {
            <article class="history-row"><span>{{ item.date | date:'dd/MM/yyyy' }}</span><span>{{ item.ancien_index }} <b>→</b> {{ item.nouveau_index }}</span><span>{{ item.consommation }} kWh</span><span>{{ fcfa(item.prix_unitaire) }}</span><strong>{{ fcfa(item.montant_du) }}</strong><button class="status" [class.paid]="item.etat_paiement === 'paye'" [disabled]="!canManage() || updating() === item.facture_id" (click)="togglePayment(item)">{{ updating() === item.facture_id ? '…' : (item.etat_paiement === 'paye' ? 'Payé' : 'En attente') }}</button></article>
          } @empty { <div class="empty-state"><h3>Aucun relevé</h3><p>Le premier relevé initialisera cet index sans facture.</p></div> }
        </section>
      } @else if (loading()) { <div class="loading-panel">Chargement de l’historique…</div> }
    </main>
  `,
})
export class HistoryPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  readonly meterId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly history = signal<MeterHistory | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly updating = signal<string | null>(null);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.history(this.meterId).subscribe({
      next: (data) => { this.history.set(data); this.loading.set(false); },
      error: (error: unknown) => { this.error.set(apiErrorMessage(error)); this.loading.set(false); },
    });
  }

  canManage(): boolean { return this.auth.user()?.role === 'proprietaire'; }
  backLink(): string { return this.canManage() ? '/proprietaire' : '/locataire'; }

  togglePayment(item: ReadingHistoryItem): void {
    if (!this.canManage()) return;
    const paid = item.etat_paiement !== 'paye';
    if (!confirm(paid ? `Confirmer le paiement de ${this.fcfa(item.montant_du)} ?` : 'Remettre cette facture en attente ?')) return;
    this.updating.set(item.facture_id);
    this.api.setInvoiceStatus(item.facture_id, paid).subscribe({
      next: () => { this.updating.set(null); this.load(); },
      error: (error: unknown) => { this.updating.set(null); this.error.set(apiErrorMessage(error)); },
    });
  }

  fcfa(value: number | string): string {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(Number(value))} FCFA`;
  }
}
