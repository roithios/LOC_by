import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService, apiErrorMessage } from '../core/api.service';
import { Concession } from '../models/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="page-shell two-columns">
      <section>
        <div class="page-heading compact-heading"><div><p class="eyebrow">CONFIGURATION</p><h1>Concessions</h1><p>Définissez le prix appliqué à chaque site.</p></div></div>
        @if (error()) { <div class="error-panel">{{ error() }}</div> }
        <section class="management-list">
          @for (concession of concessions(); track concession.id) {
            <article class="management-row">
              <div><h3>{{ concession.nom }}</h3><p>{{ concession.adresse }} · {{ concession.prix_kwh }} FCFA/kWh</p></div>
              <div class="row-actions"><a class="button ghost small" [routerLink]="['/concessions', concession.id, 'compteurs']">Compteurs</a><button class="button ghost small" (click)="edit(concession)">Modifier</button><button class="danger-text" (click)="remove(concession)">Supprimer</button></div>
            </article>
          } @empty { <p class="muted">Aucune concession enregistrée.</p> }
        </section>
      </section>
      <aside class="form-card">
        <p class="eyebrow">{{ editingId() ? 'MODIFICATION' : 'NOUVEAU SITE' }}</p>
        <h2>{{ editingId() ? 'Modifier la concession' : 'Créer une concession' }}</h2>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label>Nom de la concession<input formControlName="nom" placeholder="Ex. Villa Kégué" /></label>
          <label>Adresse<input formControlName="adresse" placeholder="Quartier, Lomé" /></label>
          <label>Prix du kWh (FCFA)<input formControlName="prixKwh" type="number" min="1" /></label>
          <button class="button primary" type="submit" [disabled]="saving()">{{ saving() ? 'Enregistrement…' : (editingId() ? 'Enregistrer les modifications' : 'Créer la concession') }}</button>
          @if (editingId()) { <button class="link-button" type="button" (click)="reset()">Annuler</button> }
        </form>
      </aside>
    </main>
  `,
})
export class ConcessionsPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  readonly concessions = signal<Concession[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2)]],
    adresse: ['', [Validators.required, Validators.minLength(3)]],
    prixKwh: [100, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.concessions().subscribe({
      next: (response) => this.concessions.set(response.concessions),
      error: (error: unknown) => this.error.set(apiErrorMessage(error)),
    });
  }

  edit(concession: Concession): void {
    this.editingId.set(concession.id);
    this.form.setValue({ nom: concession.nom, adresse: concession.adresse, prixKwh: Number(concession.prix_kwh) });
    this.error.set(null);
  }

  reset(): void {
    this.editingId.set(null);
    this.form.reset({ nom: '', adresse: '', prixKwh: 100 });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set(null);
    const value = this.form.getRawValue();
    const request = this.editingId()
      ? this.api.updateConcession(this.editingId()!, value)
      : this.api.createConcession(value);
    request.subscribe({
      next: () => { this.saving.set(false); this.reset(); this.load(); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error)); },
    });
  }

  remove(concession: Concession): void {
    if (!confirm(`Supprimer « ${concession.nom} » et ses compteurs ?`)) return;
    this.api.deleteConcession(concession.id).subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.error.set(apiErrorMessage(error)),
    });
  }
}
