import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService, apiErrorMessage } from '../core/api.service';
import { TenantDashboard } from '../models/models';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <main class="page-shell tenant-shell">
      <section class="tenant-hero"><p>MON ESPACE LOCATAIRE</p><h1>Ma consommation, sans surprise.</h1><strong>{{ fcfa(dashboard()?.montantEnAttente ?? 0) }}</strong><span>montant actuellement en attente</span></section>
      @if (loading()) { <div class="loading-panel">Chargement de vos données…</div> }
      @if (error()) { <div class="error-panel">{{ error() }}</div> }
      @if (dashboard(); as data) {
        <section class="section-heading"><div><h2>Mon compteur</h2><p>Retrouvez le dernier index et tout l’historique.</p></div></section>
        <section class="concession-grid compact">
          @for (meter of data.compteurs; track meter.id) {
            <a class="meter-card" [routerLink]="['/compteurs', meter.id, 'historique']"><span class="meter-icon">⌁</span><div><h3>{{ meter.nom_identifiant }}</h3><p>{{ meter.concession_nom }} · {{ meter.numero_compteur }}</p><strong>{{ meter.dernier_index === null ? 'Index en attente' : meter.dernier_index + ' kWh' }}</strong></div><b>→</b></a>
          } @empty { <p class="muted">Aucun sous-compteur ne vous est encore attribué.</p> }
        </section>
        <section class="section-heading"><div><h2>Mes factures</h2><p>État de paiement de vos derniers relevés.</p></div></section>
        <section class="invoice-list">
          @for (invoice of data.factures; track invoice.id) {
            <article class="invoice-row"><span class="receipt-icon">▤</span><div><h3>{{ invoice.nom_identifiant }}</h3><p>{{ invoice.date_releve | date:'dd MMMM yyyy' }}</p></div><span class="status" [class.paid]="invoice.statut === 'paye'">{{ invoice.statut === 'paye' ? 'Payé' : 'En attente' }}</span><strong>{{ fcfa(invoice.montant_du) }}</strong></article>
          } @empty { <p class="muted">Aucune facture pour le moment.</p> }
        </section>
      }
    </main>
  `,
})
export class TenantDashboardPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly dashboard = signal<TenantDashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.tenantDashboard().subscribe({
      next: (data) => { this.dashboard.set(data); this.loading.set(false); },
      error: (error: unknown) => { this.error.set(apiErrorMessage(error)); this.loading.set(false); },
    });
  }

  fcfa(value: number | string): string {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(Number(value))} FCFA`;
  }
}
