import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthGuardData, createAuthGuard } from 'keycloak-angular';
import { AppRole, AuthService } from './auth.service';

const realmRoles = ({ grantedRoles }: AuthGuardData): string[] =>
  (grantedRoles.realmRoles ?? []).map((role) => role.toUpperCase());

/** Only for logged-in users; anyone else is sent to the Keycloak login page and back to this url. */
export const authGuard: CanActivateFn = createAuthGuard<CanActivateFn>(
  async (_route, state, { authenticated }) => {
    if (authenticated) {
      return true;
    }
    await inject(AuthService).login(state.url);
    return false;
  },
);

/** Only for logged-in users with `role`; logged-in users without it go to /forbidden. */
export const roleGuard = (role: AppRole): CanActivateFn =>
  createAuthGuard<CanActivateFn>(async (_route, state, authData) => {
    if (!authData.authenticated) {
      await inject(AuthService).login(state.url);
      return false;
    }
    return realmRoles(authData).includes(role) || inject(Router).parseUrl('/forbidden');
  });

/**
 * Route `/register` has no page of its own: it opens the Keycloak registration page,
 * or goes straight to the profile if already logged in.
 */
export const registerRedirectGuard: CanActivateFn = createAuthGuard<CanActivateFn>(
  async (_route, _state, { authenticated }) => {
    if (authenticated) {
      return inject(Router).parseUrl('/profile');
    }
    await inject(AuthService).register();
    return false;
  },
);

/**
 * Route `/login` has no page of its own: it starts the Keycloak login,
 * or goes straight to the profile if already logged in.
 */
export const loginRedirectGuard: CanActivateFn = createAuthGuard<CanActivateFn>(
  async (_route, _state, { authenticated }) => {
    if (authenticated) {
      return inject(Router).parseUrl('/profile');
    }
    await inject(AuthService).login();
    return false;
  },
);
