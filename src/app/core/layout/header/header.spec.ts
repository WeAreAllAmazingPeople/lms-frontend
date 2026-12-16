import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Header } from './header';
import { ThemeService } from '../../services/theme.service';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';

@Component({ template: '' })
class DummyPage {}

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<Header>;
  let component: Header;
  let el: HTMLElement;
  let router: Router;
  let theme: ThemeService;
  let kc: KeycloakTestController;

  const query = <T extends Element = HTMLElement>(selector: string) =>
    el.querySelector(selector) as T;

  const themeButton = () => el.querySelectorAll<HTMLButtonElement>('.actions .btn-icon')[0];

  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('lms-theme', 'light');
    kc = new KeycloakTestController();

    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([
          { path: 'courses', component: DummyPage },
          { path: 'old', redirectTo: 'courses' },
        ]),
        kc.providers,
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    theme = TestBed.inject(ThemeService);
    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => localStorage.clear());

  it('creates', () => {
    expect(component).toBeTruthy();
  });

  describe('terminal path', () => {
    it('shows only ~/lms on the root url', () => {
      expect(query('.term-path__root').textContent).toBe('~/lms');
      expect(query('.term-path__current').textContent?.trim()).toBe('');
    });

    it('shows the current route after navigation', async () => {
      await router.navigateByUrl('/courses');
      await fixture.whenStable();
      expect(query('.term-path__current').textContent?.trim()).toBe('/courses');
    });

    it('strips query params and fragments', async () => {
      await router.navigateByUrl('/courses?page=2#top');
      await fixture.whenStable();
      expect(query('.term-path__current').textContent?.trim()).toBe('/courses');
    });

    it('uses the url after redirects', async () => {
      await router.navigateByUrl('/old');
      await fixture.whenStable();
      expect(query('.term-path__current').textContent?.trim()).toBe('/courses');
    });
  });

  describe('menu button', () => {
    it('emits menuToggle when clicked', () => {
      const spy = vi.fn();
      component.menuToggle.subscribe(spy);
      query<HTMLButtonElement>('button[aria-controls="app-sidebar"]').click();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('reflects the navOpen input in aria-expanded', async () => {
      const button = () => query('button[aria-controls="app-sidebar"]');
      expect(button().getAttribute('aria-expanded')).toBe('false');
      fixture.componentRef.setInput('navOpen', true);
      await fixture.whenStable();
      expect(button().getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('theme toggle', () => {
    it('shows the moon icon and "dark mode" label in light mode', () => {
      expect(themeButton().getAttribute('aria-label')).toBe('Switch to dark mode');
      expect(themeButton().getAttribute('title')).toBe('Dark mode');
      expect(themeButton().querySelector('i')!.classList).toContain('bi-moon-stars');
    });

    it('switches to dark mode when clicked', async () => {
      themeButton().click();
      await fixture.whenStable();
      expect(theme.theme()).toBe('dark');
      expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
      expect(localStorage.getItem('lms-theme')).toBe('dark');
      expect(themeButton().getAttribute('aria-label')).toBe('Switch to light mode');
      expect(themeButton().getAttribute('title')).toBe('Light mode');
      expect(themeButton().querySelector('i')!.classList).toContain('bi-sun');
    });

    it('switches back to light mode on a second click', async () => {
      themeButton().click();
      await fixture.whenStable();
      themeButton().click();
      await fixture.whenStable();
      expect(theme.theme()).toBe('light');
      expect(localStorage.getItem('lms-theme')).toBe('light');
    });
  });

  it('has no search bar or notifications bell', () => {
    expect(query('form.search')).toBeNull();
    expect(query('button[aria-label="Notifications"]')).toBeNull();
  });

  describe('login state', () => {
    const loginButton = () => query<HTMLButtonElement>('.btn-login');
    const registerButton = () => query<HTMLButtonElement>('.btn-register');
    const userLink = () => query<HTMLAnchorElement>('.user');
    const logoutButton = () => query<HTMLButtonElement>('button[aria-label="Log out"]');

    it('shows Register and Log in buttons when logged out', () => {
      expect(registerButton().textContent?.trim()).toBe('Register');
      expect(loginButton().textContent?.trim()).toBe('Log in');
      expect(userLink()).toBeNull();
      expect(logoutButton()).toBeNull();
    });

    it('opens the Keycloak registration page and comes back on the start page', () => {
      registerButton().click();
      expect(kc.keycloak.register).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/start`,
      });
      expect(kc.keycloak.login).not.toHaveBeenCalled();
    });

    it('on the home page, starts the Keycloak login and comes back on the start page', () => {
      loginButton().click();
      expect(kc.keycloak.login).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/start`,
      });
    });

    it('on another page, comes back on that page after logging in', async () => {
      await router.navigateByUrl('/courses?page=2');
      loginButton().click();
      expect(kc.keycloak.login).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/courses?page=2`,
      });
    });

    it('shows "Logged in as student <name>" and hides Log in when logged in as a student', async () => {
      kc.loginAs({ displayName: 'Jane Doe', roles: ['student'] });
      await fixture.whenStable();
      expect(loginButton()).toBeNull();
      expect(registerButton()).toBeNull();
      expect(query('.user__label').textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Logged in as student Jane Doe',
      );
      expect(userLink().getAttribute('href')).toBe('/profile');
      expect(query('.avatar').textContent?.trim()).toBe('JD');
    });

    it('shows "Logged in as coach <name>" for a coach', async () => {
      kc.loginAs({ displayName: 'Carl Coach', roles: ['coach'] });
      await fixture.whenStable();
      expect(query('.user__label').textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Logged in as coach Carl Coach',
      );
    });

    it('logs out via Keycloak and shows Log in again', async () => {
      kc.loginAs();
      await fixture.whenStable();
      logoutButton().click();
      expect(kc.keycloak.logout).toHaveBeenCalledWith({
        redirectUri: `${window.location.origin}/`,
      });

      kc.logOut();
      await fixture.whenStable();
      expect(loginButton()).toBeTruthy();
      expect(userLink()).toBeNull();
    });
  });
});
