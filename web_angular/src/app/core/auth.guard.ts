import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { UserRole } from '../models/models';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.user() ? true : inject(Router).createUrlTree(['/connexion']);
};

export const roleGuard = (role: UserRole): CanActivateFn => () => {
  const auth = inject(AuthService);
  if (!auth.user()) return inject(Router).createUrlTree(['/connexion']);
  return auth.user()?.role === role ? true : inject(Router).createUrlTree([auth.user()?.role === 'proprietaire' ? '/proprietaire' : '/locataire']);
};
