import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService, apiErrorMessage } from '../core/api.service';
import { OwnerDashboard } from '../models/models';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="page-shell">
      <section class="page-heading">
        <div><p class="eyebrow">PILOTAGE</p><h1>Tableau de bord</h1><p>Vos concessions et leurs performances, en temps réel.</p></div>
        <a class="button primary" routerLink="/concessions">Gérer les concessions <span>→</span></a>
      </section>
      @if (loading()) { <div class="loading-panel">Chargement du tableau de bord…</div> }
      @if (error()) { <div class="error-panel">{{ error() }} <button class="link-button" (click)="load()">Réessayer</button></div> }
      @if (dashboard(); as data) {
        <section class="metric-grid">
          <article class="metric-card"><span class="metric-icon green">◒</span><div><p>Total encaissé</p><strong>{{ fcfa(data.kpis.total_encaisse) }}</strong><small>Montants réglés</small></div></article>
          <article class="metric-card"><span class="metric-icon orange">!</span><div><p>Impayés</p><strong>{{ fcfa(data.kpis.impayes) }}</strong><small>À suivre</small></div></article>
          <article class="metric-card"><span class="metric-icon blue">⌁</span><div><p>Compteurs actifs</p><strong>{{ data.kpis.compteurs_actifs }}</strong><small>Dans vos concessions</small></div></article>
        </section>
        <section class="section-heading"><div><h2>Mes concessions</h2><p>Accédez aux compteurs et saisissez rapidement un relevé.</p></div></section>
        @if (data.concessions.length === 0) {
          <section class="empty-state"><span>⌂</span><h3>Votre portefeuille est prêt</h3><p>Ajoutez votre première concession pour commencer.</p><a class="button primary" routerLink="/concessions">Créer une concession</a></section>
        } @else {
          <section class="concession-grid">
            @for (concession of data.concessions; track concession.id) {
              <article class="concession-card">
                <div class="card-top"><span class="building-icon">⌂</span><span class="pill">{{ concession.compteurs_actifs ?? 0 }} compteur(s)</span></div>
                <h3>{{ concession.nom }}</h3><p>{{ concession.adresse }}</p>
                <div class="concession-footer"><span>{{ fcfa(concession.prix_kwh) }}/kWh</span><a [routerLink]="['/concessions', concession.id, 'compteurs']">Ouvrir <b>→</b></a></div>
              </article>
            }
          </section>
        }
      }
    </main>
  `,
})
export class OwnerDashboardPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly dashboard = signal<OwnerDashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.ownerDashboard().subscribe({
      next: (data) => {
        this.dashboard.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(apiErrorMessage(error));
        this.loading.set(false);
      },
    });
  }

  fcfa(value: number | string): string {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(Number(value))} FCFA`;
  }
}
