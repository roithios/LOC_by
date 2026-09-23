import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService, apiErrorMessage } from '../core/api.service';
import { Submeter, Tenant } from '../models/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="page-shell two-columns">
      <section>
        <a class="back-link" routerLink="/concessions">← Retour aux concessions</a>
        <div class="page-heading compact-heading"><div><p class="eyebrow">SOUS-COMPTEURS</p><h1>Compteurs de la concession</h1><p>Attribuez chaque compteur à son locataire.</p></div></div>
        @if (error()) { <div class="error-panel">{{ error() }}</div> }
        <section class="management-list">
          @for (meter of meters(); track meter.id) {
            <article class="management-row"><div><h3>{{ meter.nom_identifiant }}</h3><p>{{ meter.numero_compteur }} · {{ meter.locataire_nom ?? 'Locataire non renseigné' }}</p><small>Dernier index : {{ meter.dernier_index ?? 'Aucun relevé' }}</small></div><div class="row-actions"><a class="button ghost small" [routerLink]="['/releves/nouveau', meter.id]">Nouveau relevé</a><a class="button ghost small" [routerLink]="['/compteurs', meter.id, 'historique']">Historique</a><button class="danger-text" (click)="remove(meter)">Supprimer</button></div></article>
          } @empty { <p class="muted">Aucun compteur pour le moment.</p> }
        </section>
      </section>
      <aside class="form-card">
        <p class="eyebrow">NOUVEAU COMPTEUR</p><h2>Associer un locataire</h2>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label>Identifiant affiché<input formControlName="nomIdentifiant" placeholder="Chambre 1 / Famille A." /></label>
          <label>N° du sous-compteur<input formControlName="numeroCompteur" placeholder="SC-2026-001" /></label>
          <label>Locataire<select formControlName="locataireId"><option value="">Sélectionner un locataire</option>@for (tenant of tenants(); track tenant.id) { <option [value]="tenant.id">{{ tenant.full_name }} — {{ tenant.email }}</option> }</select></label>
          <button class="button primary" [disabled]="saving()" type="submit">{{ saving() ? 'Association…' : 'Associer le compteur' }}</button>
        </form>
      </aside>
    </main>
  `,
})
export class MeterManagementPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly concessionId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly meters = signal<Submeter[]>([]);
  readonly tenants = signal<Tenant[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    nomIdentifiant: ['', [Validators.required, Validators.minLength(2)]],
    numeroCompteur: ['', [Validators.required, Validators.minLength(2)]],
    locataireId: ['', Validators.required],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    forkJoin({ meters: this.api.meters(this.concessionId), tenants: this.api.tenants() }).subscribe({
      next: (data) => { this.meters.set(data.meters.sousCompteurs); this.tenants.set(data.tenants.locataires); },
      error: (error: unknown) => this.error.set(apiErrorMessage(error)),
    });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const value = this.form.getRawValue();
    this.api.createMeter({ ...value, concessionId: this.concessionId }).subscribe({
      next: () => { this.saving.set(false); this.form.reset({ nomIdentifiant: '', numeroCompteur: '', locataireId: '' }); this.load(); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error)); },
    });
  }

  remove(meter: Submeter): void {
    if (!confirm(`Supprimer le compteur ${meter.nom_identifiant} ?`)) return;
    this.api.deleteMeter(meter.id).subscribe({ next: () => this.load(), error: (error: unknown) => this.error.set(apiErrorMessage(error)) });
  }
}
