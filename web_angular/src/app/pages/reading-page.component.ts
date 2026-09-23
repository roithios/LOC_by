import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiService, apiErrorMessage } from '../core/api.service';
import { Submeter } from '../models/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="reading-shell">
      <a class="back-link" [routerLink]="['/compteurs', meterId, 'historique']">← Retour à l’historique</a>
      @if (meter(); as data) {
        <section class="reading-card">
          <div class="reading-title"><span class="meter-icon">⌁</span><div><p class="eyebrow">SAISIE SÉCURISÉE</p><h1>Nouveau relevé</h1><p>{{ data.nom_identifiant }} · {{ data.concession_nom }}</p></div></div>
          <div class="old-index"><span>Dernier index enregistré</span><strong>{{ data.dernier_index === null ? 'Aucun — initialisation' : data.dernier_index + ' kWh' }}</strong></div>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <label>Nouvel index (kWh)<input formControlName="indexValue" type="number" min="0" step="0.001" autofocus /></label>
            @if (indexInvalid()) { <p class="form-error">Le nouvel index doit être strictement supérieur à l’ancien index.</p> }
            <section class="calculation"><div><span>Consommation nette</span><strong>{{ consumption().toLocaleString('fr-FR') }} kWh</strong></div><div><span>Prix unitaire</span><strong>{{ fcfa(data.prix_kwh) }}/kWh</strong></div><div class="total"><span>Montant estimé</span><strong>{{ fcfa(amount()) }}</strong></div></section>
            <label class="photo-input">Photo du compteur (facultative)<input type="file" accept="image/*" capture="environment" (change)="selectPhoto($event)" /><span>{{ photo()?.name ?? 'Choisir ou prendre une photo' }}</span></label>
            @if (error()) { <p class="form-error">{{ error() }}</p> }
            <button class="button primary wide" [disabled]="saving() || indexInvalid()" type="submit">{{ saving() ? 'Enregistrement…' : 'Valider le relevé et créer la facture' }}</button>
          </form>
        </section>
      } @else if (loading()) { <div class="loading-panel">Chargement du sous-compteur…</div> }
    </main>
  `,
})
export class ReadingPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly meterId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly meter = signal<Submeter | null>(null);
  readonly photo = signal<File | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({ indexValue: [0, [Validators.required, Validators.min(0)]] });

  ngOnInit(): void {
    this.api.meter(this.meterId).subscribe({
      next: (response) => { this.meter.set(response.sousCompteur); this.loading.set(false); },
      error: (error: unknown) => { this.error.set(apiErrorMessage(error)); this.loading.set(false); },
    });
  }

  consumption(): number {
    const oldIndex = this.meter()?.dernier_index;
    const newIndex = this.form.controls.indexValue.value;
    return oldIndex === null || oldIndex === undefined ? 0 : Math.max(0, newIndex - Number(oldIndex));
  }

  amount(): number { return this.consumption() * Number(this.meter()?.prix_kwh ?? 0); }

  indexInvalid(): boolean {
    const oldIndex = this.meter()?.dernier_index;
    return oldIndex !== null && oldIndex !== undefined && this.form.controls.indexValue.value <= Number(oldIndex);
  }

  selectPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.photo.set(input.files?.item(0) ?? null);
  }

  submit(): void {
    if (this.form.invalid || this.indexInvalid()) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set(null);
    this.api.createReading(this.meterId, this.form.controls.indexValue.value, this.photo() ?? undefined).subscribe({
      next: () => void this.router.navigate(['/compteurs', this.meterId, 'historique']),
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error)); },
    });
  }

  fcfa(value: number | string): string {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(Number(value))} FCFA`;
  }
}
