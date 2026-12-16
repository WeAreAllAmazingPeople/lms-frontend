import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { KeycloakTestController } from '../../../testing/keycloak-mock';

describe('AuthService', () => {
  let kc: KeycloakTestController;
  let auth: AuthService;

  beforeEach(() => {
    kc = new KeycloakTestController();
    TestBed.configureTestingModule({ providers: [kc.providers] });
    auth = TestBed.inject(AuthService);
  });

  describe('when logged out', () => {
    it('is not logged in and has no user data', () => {
      expect(auth.isLoggedIn()).toBe(false);
      expect(auth.displayName()).toBe('');
      expect(auth.email()).toBe('');
      expect(auth.roles()).toEqual([]);
      expect(auth.isCoach()).toBe(false);
      expect(auth.userId()).toBe('');
    });

    it('opens the Keycloak registration page, returning to the start page', async () => {
      await auth.register();
      expect(kc.keycloak.register).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/start`,
      });
    });
  });

  describe('when logged in', () => {
    it('exposes the user name, email and roles', () => {
      kc.loginAs({ id: 'jane-id', displayName: 'Jane Doe', roles: ['student'] });
      expect(auth.isLoggedIn()).toBe(true);
      expect(auth.userId()).toBe('jane-id');
      expect(auth.displayName()).toBe('Jane Doe');
      expect(auth.email()).toBe('jane@example.com');
      expect(auth.roles()).toEqual(['STUDENT']);
      expect(auth.hasRole('STUDENT')).toBe(true);
      expect(auth.isStudent()).toBe(true);
      expect(auth.roleLabel()).toBe('student');
    });

    it('recognises coaches by realm role, in any case', () => {
      kc.loginAs({ roles: ['coach'] });
      expect(auth.isCoach()).toBe(true);
      expect(auth.isStudent()).toBe(false);
      expect(auth.roleLabel()).toBe('coach');
    });

    it('treats a user with both the coach and the student role as a coach, not a student', () => {
      kc.loginAs({ roles: ['coach', 'student'] });
      expect(auth.isCoach()).toBe(true);
      expect(auth.isStudent()).toBe(false);
    });

    it('ignores client roles', () => {
      kc.loginAs({
        roles: ['student'],
        extra: { resource_access: { 'lms-frontend': { roles: ['coach'] } } },
      });
      expect(auth.roles()).toEqual(['STUDENT']);
      expect(auth.isCoach()).toBe(false);
    });

    it('only uses the display_name claim as display name', () => {
      kc.loginAs({
        displayName: '',
        extra: { name: 'Jane Doe', given_name: 'Jane', preferred_username: 'jdoe' },
      });
      expect(auth.displayName()).toBe('');
    });

    it('refreshes the token right away, and reports a failed refresh as false', async () => {
      kc.loginAs();
      expect(await auth.refreshToken()).toBe(true);
      expect(kc.keycloak.updateToken).toHaveBeenCalledWith(-1);

      kc.keycloak.updateToken.mockRejectedValueOnce(new Error('session expired'));
      expect(await auth.refreshToken()).toBe(false);
    });
  });
});
