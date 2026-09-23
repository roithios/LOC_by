import { Routes } from '@angular/router';

import { authGuard, roleGuard } from './core/auth.guard';
import { ConcessionsPageComponent } from './pages/concessions-page.component';
import { HistoryPageComponent } from './pages/history-page.component';
import { LoginPageComponent } from './pages/login-page.component';
import { MeterManagementPageComponent } from './pages/meter-management-page.component';
import { OwnerDashboardPageComponent } from './pages/owner-dashboard-page.component';
import { ReadingPageComponent } from './pages/reading-page.component';
import { TenantDashboardPageComponent } from './pages/tenant-dashboard-page.component';

export const routes: Routes = [
  { path: 'connexion', component: LoginPageComponent },
  { path: 'proprietaire', component: OwnerDashboardPageComponent, canActivate: [authGuard, roleGuard('proprietaire')] },
  { path: 'concessions', component: ConcessionsPageComponent, canActivate: [authGuard, roleGuard('proprietaire')] },
  { path: 'concessions/:id/compteurs', component: MeterManagementPageComponent, canActivate: [authGuard, roleGuard('proprietaire')] },
  { path: 'releves/nouveau/:id', component: ReadingPageComponent, canActivate: [authGuard, roleGuard('proprietaire')] },
  { path: 'compteurs/:id/historique', component: HistoryPageComponent, canActivate: [authGuard] },
  { path: 'locataire', component: TenantDashboardPageComponent, canActivate: [authGuard, roleGuard('locataire')] },
  { path: '', pathMatch: 'full', redirectTo: 'connexion' },
  { path: '**', redirectTo: 'connexion' },
];
