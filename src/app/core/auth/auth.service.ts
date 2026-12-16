import { computed, inject, Injectable } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Router } from '@angular/router';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_EVENT_SIGNAL } from 'keycloak-angular';

export type AppRole = 'STUDENT' | 'COACH';

/**
 * Page that sends a user who just logged in or registered to their own start page
 * (coaches: the dashboard, students: their classes). See `landingGuard`.
 */
export const LOGIN_REDIRECT_PATH = '/start';

/**
 * Thin wrapper around keycloak-js that exposes the login state as signals,
 * so components never have to talk to Keycloak directly.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(Keycloak);
  private readonly keycloakEvents = inject(KEYCLOAK_EVENT_SIGNAL);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  // keycloak-js is not reactive: every Keycloak event (ready, login, token refresh,
  // logout, ...) re-reads its state so the signals below stay up to date.
  private readonly state = computed(() => {
    this.keycloakEvents();
    return {
      authenticated: this.keycloak.authenticated ?? false,
      token: this.keycloak.tokenParsed,
    };
  });

  readonly isLoggedIn = computed(() => this.state().authenticated);

  /** Keycloak id (`sub`) of the logged-in user, or '' when logged out. Stays equal across token refreshes. */
  readonly userId = computed(() =>
    this.isLoggedIn() ? ((this.state().token?.sub as string | undefined) ?? '') : '',
  );

  readonly displayName = computed(() => {
    const token = this.state().token;
    if (!this.isLoggedIn() || !token) {
      return '';
    }
    return (token['display_name'] || '') as string;
  });

  readonly email = computed(() =>
    this.isLoggedIn() ? ((this.state().token?.['email'] as string | undefined) ?? '') : '',
  );

  readonly roles = computed(() => {
    const token = this.state().token;

    if (!this.isLoggedIn() || !token) {
      return [];
    }

    const realmRoles = token.realm_access?.roles ?? [];
    return [...new Set(realmRoles.map((role) => role.toUpperCase()))];
  });

  readonly isCoach = computed(() => this.hasRole('COACH'));

  /**
   * Only students have progress (PRO-1). Coaches often have the STUDENT role in Keycloak too;
   * like the backend (TokenClaims.role), a user with both roles counts as a coach.
   */
  readonly isStudent = computed(() => this.hasRole('STUDENT') && !this.isCoach());

  /** How the user is described in the UI: 'coach' or 'student'. */
  readonly roleLabel = computed(() => (this.isCoach() ? 'coach' : 'student'));

  hasRole(role: AppRole | string): boolean {
    return this.roles().includes(role.toUpperCase());
  }

  /**
   * Sends the user to the Keycloak login page; afterwards Keycloak redirects back to `redirectPath`.
   * By default that is the page the user is on now, or their start page when they are on the home page.
   */
  login(redirectPath: string = this.currentPageOrStart()): Promise<void> {
    return this.keycloak.login({ redirectUri: this.absoluteUrl(redirectPath) });
  }

  /**
   * Sends the visitor to the Keycloak registration page; once registered they are logged in
   * and Keycloak redirects back to `redirectPath`.
   */
  register(redirectPath: string = LOGIN_REDIRECT_PATH): Promise<void> {
    return this.keycloak.register({ redirectUri: this.absoluteUrl(redirectPath) });
  }

  /**
   * Gets a new token from Keycloak right away, so a changed name or email shows up
   * without logging in again. Resolves to false when the refresh failed.
   */
  refreshToken(): Promise<boolean> {
    return this.keycloak.updateToken(-1).catch(() => false);
  }

  /** Ends the Keycloak session and returns to the home page. */
  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: this.absoluteUrl('/') });
  }

  private currentPageOrStart(): string {
    const url = this.router.url;
    return url === '/' || url === '' ? LOGIN_REDIRECT_PATH : url;
  }

  private absoluteUrl(path: string): string {
    return this.document.baseURI.replace(/\/$/, '') + (path.startsWith('/') ? path : '/' + path);
  }

  changePassword(): Promise<void> {
    return this.keycloak.login({
      action: 'UPDATE_PASSWORD',
      redirectUri: this.absoluteUrl('/profile'),
    });
  }
}
