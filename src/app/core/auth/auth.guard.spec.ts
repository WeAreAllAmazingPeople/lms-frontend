import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideRouter } from '@angular/router';
import {
  authGuard,
  landingGuard,
  loginRedirectGuard,
  registerRedirectGuard,
  roleGuard,
} from './auth.guard';
import { KeycloakTestController } from '../../../testing/keycloak-mock';

describe('auth guards', () => {
  let kc: KeycloakTestController;

  const run = (guard: CanActivateFn, url = '/courses/1') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as Promise<boolean | UrlTree>;

  const serialize = (result: boolean | UrlTree) =>
    result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result;

  beforeEach(() => {
    kc = new KeycloakTestController();
    TestBed.configureTestingModule({ providers: [provideRouter([]), kc.providers] });
  });

  describe('authGuard', () => {
    it('lets logged-in users through', async () => {
      kc.loginAs();
      expect(await run(authGuard)).toBe(true);
      expect(kc.keycloak.login).not.toHaveBeenCalled();
    });

    it('sends other users to the Keycloak login and back to the requested page', async () => {
      expect(await run(authGuard, '/courses/1')).toBe(false);
      expect(kc.keycloak.login).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/courses/1`,
      });
    });
  });

  describe("roleGuard('COACH')", () => {
    const coachOnly = roleGuard('COACH');

    it('lets coaches through (realm role, any case)', async () => {
      kc.loginAs({ roles: ['coach'] });
      expect(await run(coachOnly)).toBe(true);
    });

    it('ignores a COACH client role', async () => {
      kc.loginAs({
        roles: ['student'],
        extra: { resource_access: { 'lms-frontend': { roles: ['coach'] } } },
      });
      expect(serialize(await run(coachOnly))).toBe('/forbidden');
    });

    it('redirects students to /forbidden', async () => {
      kc.loginAs({ roles: ['student'] });
      expect(serialize(await run(coachOnly))).toBe('/forbidden');
    });

    it('sends logged-out users to the Keycloak login', async () => {
      expect(await run(coachOnly, '/coach')).toBe(false);
      expect(kc.keycloak.login).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/coach`,
      });
    });
  });

  describe('loginRedirectGuard (/login)', () => {
    it('starts the Keycloak login, returning to the start page', async () => {
      expect(await run(loginRedirectGuard, '/login')).toBe(false);
      expect(kc.keycloak.login).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/start`,
      });
    });

    it('goes straight to the start page when already logged in', async () => {
      kc.loginAs();
      expect(serialize(await run(loginRedirectGuard, '/login'))).toBe('/start');
      expect(kc.keycloak.login).not.toHaveBeenCalled();
    });
  });

  describe('registerRedirectGuard (/register)', () => {
    it('opens the Keycloak registration page, returning to the start page', async () => {
      expect(await run(registerRedirectGuard, '/register')).toBe(false);
      expect(kc.keycloak.register).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/start`,
      });
    });

    it('goes straight to the start page when already logged in', async () => {
      kc.loginAs();
      expect(serialize(await run(registerRedirectGuard, '/register'))).toBe('/start');
      expect(kc.keycloak.register).not.toHaveBeenCalled();
    });
  });

  describe('landingGuard (/start)', () => {
    it('sends coaches to the dashboard', async () => {
      kc.loginAs({ roles: ['coach', 'student'] });
      expect(serialize(await run(landingGuard, '/start'))).toBe('/dashboard');
    });

    it('sends students to their classes', async () => {
      kc.loginAs({ roles: ['student'] });
      expect(serialize(await run(landingGuard, '/start'))).toBe('/my-classes');
    });

    it('starts the Keycloak login for logged-out users', async () => {
      expect(await run(landingGuard, '/start')).toBe(false);
      expect(kc.keycloak.login).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/start`,
      });
    });
  });
});
