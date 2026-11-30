import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';
import { AuthService } from '../services/auth';

function waitUser(): Promise<User | null> {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (u) => {
      unsub();
      resolve(u);
    });
  });
}

// Pages réservées aux utilisateurs connectés
export const authGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const user = await waitUser();
  if (!user) {
    router.navigate(['/login']);
    return false;
  }
  return true;
};

// Page réservée à l'administrateur
export const adminGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const service = inject(AuthService);
  const user = await waitUser();
  if (user && (await service.isAdmin(user.uid))) return true;
  router.navigate(['/']);
  return false;
};