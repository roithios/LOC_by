import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    @if (auth.user(); as user) {
      <header class="topbar">
        <a class="brand" [routerLink]="user.role === 'proprietaire' ? '/proprietaire' : '/locataire'">
          <img class="brand-mark" src="logo.svg" alt="" width="32" height="32"><span>LOC_by</span>
        </a>
        <nav>
          @if (user.role === 'proprietaire') {
            <a routerLink="/proprietaire">Tableau de bord</a>
            <a routerLink="/concessions">Concessions</a>
          }
          <button class="icon-button" type="button" (click)="toggleTheme()" aria-label="Changer de thème">{{ darkMode() ? '☀' : '◐' }}</button>
          <button class="profile-button" type="button" (click)="logout()"><span>{{ user.fullName.charAt(0) }}</span>{{ user.fullName }} · Déconnexion</button>
        </nav>
      </header>
    }
    <router-outlet />
  `,
})
export class AppComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly darkMode = signal(false);

  ngOnInit(): void {
    this.auth.restore().subscribe();
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/connexion');
  }

  toggleTheme(): void {
    this.darkMode.update((value) => !value);
    document.body.classList.toggle('dark-theme', this.darkMode());
  }
}
