import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthGuardData, createAuthGuard } from 'keycloak-angular';
import { AppRole, AuthService, LOGIN_REDIRECT_PATH } from './auth.service';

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
 * Route `/start` has no page of its own: it sends a logged-in user to their start page,
 * the dashboard for coaches and their classes for students. Used right after logging in.
 */
export const landingGuard: CanActivateFn = createAuthGuard<CanActivateFn>(
  async (_route, _state, authData) => {
    if (!authData.authenticated) {
      await inject(AuthService).login(LOGIN_REDIRECT_PATH);
      return false;
    }
    return inject(Router).parseUrl(
      realmRoles(authData).includes('COACH') ? '/dashboard' : '/my-classes',
    );
  },
);

/**
 * Route `/register` has no page of its own: it opens the Keycloak registration page,
 * or goes straight to the start page if already logged in.
 */
export const registerRedirectGuard: CanActivateFn = createAuthGuard<CanActivateFn>(
  async (_route, _state, { authenticated }) => {
    if (authenticated) {
      return inject(Router).parseUrl(LOGIN_REDIRECT_PATH);
    }
    await inject(AuthService).register();
    return false;
  },
);

/**
 * Route `/login` has no page of its own: it starts the Keycloak login,
 * or goes straight to the start page if already logged in.
 */
export const loginRedirectGuard: CanActivateFn = createAuthGuard<CanActivateFn>(
  async (_route, _state, { authenticated }) => {
    if (authenticated) {
      return inject(Router).parseUrl(LOGIN_REDIRECT_PATH);
    }
    await inject(AuthService).login(LOGIN_REDIRECT_PATH);
    return false;
  },
);
