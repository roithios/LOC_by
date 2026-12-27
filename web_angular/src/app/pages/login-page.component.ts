import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { apiErrorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { User, UserRole } from '../models/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <main class="auth-layout">
      <section class="auth-intro">
        <img class="logo-large" src="logo.svg" alt="LOC_by" width="58" height="58">
        <p class="eyebrow">ÉNERGIE PARTAGÉE, GESTION SIMPLIFIÉE</p>
        <h1>Chaque kWh devient limpide.</h1>
        <p>LOC_by permet aux concessions togolaises de répartir leurs consommations avec clarté et confiance.</p>
        <div class="intro-stat"><strong>Index précis.</strong><span>Factures justes.</span></div>
      </section>
      <section class="auth-card-wrap">
        <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()">
          <p class="eyebrow">BIENVENUE</p>
          <h2>{{ registering() ? 'Créer un compte' : 'Connexion à votre espace' }}</h2>
          @if (registering()) {
            <label>Nom complet<input formControlName="fullName" placeholder="Ex. Ama Kossi" /></label>
          }
          <label>Adresse e-mail<input formControlName="email" type="email" placeholder="vous@exemple.tg" /></label>
          <label>Mot de passe<input formControlName="password" type="password" placeholder="8 caractères minimum" /></label>
          @if (registering()) {
            <label>Votre profil
              <select formControlName="role"><option value="proprietaire">Propriétaire</option><option value="locataire">Locataire</option></select>
            </label>
          }
          @if (error()) { <p class="form-error">{{ error() }}</p> }
          <button class="button primary" [disabled]="loading()" type="submit">{{ loading() ? 'Patientez…' : (registering() ? 'Créer mon compte' : 'Se connecter') }}</button>
          <button class="link-button" type="button" (click)="switchMode()">{{ registering() ? 'J’ai déjà un compte' : 'Créer un compte' }}</button>
        </form>
      </section>
    </main>
  `,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly registering = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['proprietaire' as UserRole],
  });

  switchMode(): void {
    this.registering.update((value) => !value);
    this.error.set(null);
  }

  submit(): void {
    if (this.form.invalid || (this.registering() && this.form.controls.fullName.invalid)) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const value = this.form.getRawValue();
    const action = this.registering()
      ? this.auth.register(value.fullName, value.email, value.password, value.role)
      : this.auth.login(value.email, value.password);
    action.subscribe({
      next: (user: User) => void this.router.navigateByUrl(user.role === 'proprietaire' ? '/proprietaire' : '/locataire'),
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(error));
      },
    });
  }
}
