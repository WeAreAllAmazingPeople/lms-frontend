import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { Layout } from './layout';
import { KeycloakTestController, provideKeycloakMock } from '../../../testing/keycloak-mock';
import { CURRENT_USER_URL } from '../user/current-user.service';

@Component({ template: '<p class="routed-page">routed page</p>' })
class DummyPage {}

describe('LayoutComponent', () => {
  let fixture: ComponentFixture<Layout>;
  let component: Layout;
  let el: HTMLElement;

  const shell = () => el.querySelector('.app-shell') as HTMLElement;
  const isOpen = () => shell().classList.contains('nav-open');
  const menuButton = () =>
    el.querySelector('button[aria-controls="app-sidebar"]') as HTMLButtonElement;

  const openNav = async () => {
    menuButton().click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Layout],
      providers: [
        provideRouter([
          { path: 'dashboard', component: DummyPage },
          { path: 'courses', component: DummyPage },
          { path: '**', component: DummyPage },
        ]),
        provideKeycloakMock(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Layout);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => localStorage.clear());

  it('creates', () => {
    expect(component).toBeTruthy();
  });

  it('renders the header, footer and a router outlet', () => {
    expect(el.querySelector('app-header')).toBeTruthy();
    expect(el.querySelector('app-footer')).toBeTruthy();
    expect(el.querySelector('main#main-content router-outlet')).toBeTruthy();
  });

  it('renders every nav group and item', () => {
    const labels = Array.from(el.querySelectorAll('.side-nav__label')).map((l) =>
      l.textContent?.trim(),
    );
    expect(labels).toEqual(['// learn']);

    // Logged out: only the courses.
    const links = el.querySelectorAll<HTMLAnchorElement>('.side-link');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe('/courses');
    expect(links[0].textContent?.trim()).toBe('Courses');
    expect(links[0].querySelector('i')!.classList).toContain('bi-journal-code');
  });

  it('shows the environment of the build in the sidebar footer', () => {
    expect(el.querySelector('.sidebar-foot')?.textContent?.trim()).toBe('env: development');
  });

  it('has a skip link to the main content', () => {
    const skip = el.querySelector('.skip-link') as HTMLAnchorElement;
    expect(skip.getAttribute('href')).toBe('#main-content');
  });

  it('starts with the navigation closed', () => {
    expect(isOpen()).toBe(false);
  });

  describe('opening and closing the navigation', () => {
    it('opens when the header menu button is clicked', async () => {
      await openNav();
      expect(isOpen()).toBe(true);
      expect(menuButton().getAttribute('aria-expanded')).toBe('true');
    });

    it('closes when the header menu button is clicked again', async () => {
      await openNav();
      await openNav();
      expect(isOpen()).toBe(false);
    });

    it('closes when the backdrop is clicked', async () => {
      await openNav();
      (el.querySelector('.app-backdrop') as HTMLElement).click();
      await fixture.whenStable();
      expect(isOpen()).toBe(false);
    });

    it('closes when Escape is pressed', async () => {
      await openNav();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();
      expect(isOpen()).toBe(false);
    });

    it('stays closed when Escape is pressed while already closed', async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();
      expect(isOpen()).toBe(false);
    });

    it('closes when a nav link is clicked', async () => {
      await openNav();
      (el.querySelectorAll('.side-link')[0] as HTMLElement).click();
      await fixture.whenStable();
      expect(isOpen()).toBe(false);
    });

    it('closes when the brand link is clicked', async () => {
      await openNav();
      (el.querySelector('.brand') as HTMLElement).click();
      await fixture.whenStable();
      expect(isOpen()).toBe(false);
    });

    it('toggleNav() and closeNav() update the state directly', async () => {
      component.toggleNav();
      await fixture.whenStable();
      expect(isOpen()).toBe(true);
      component.closeNav();
      await fixture.whenStable();
      expect(isOpen()).toBe(false);
    });
  });

  describe('routing', () => {
    it('marks the active link and sets aria-current', async () => {
      await TestBed.inject(Router).navigateByUrl('/courses');
      await fixture.whenStable();
      const active = el.querySelector('.side-link.active') as HTMLAnchorElement;
      expect(active.textContent?.trim()).toBe('Courses');
      expect(active.getAttribute('aria-current')).toBe('page');
    });

    it('renders the routed page inside the main area', async () => {
      await TestBed.inject(Router).navigateByUrl('/dashboard');
      await fixture.whenStable();
      expect(el.querySelector('main .routed-page')).toBeTruthy();
    });
  });
});

describe('LayoutComponent – saving the logged-in user', () => {
  it('shows an error when the backend could not save the user, and hides it otherwise', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const kc = new KeycloakTestController();
    TestBed.configureTestingModule({
      imports: [Layout],
      providers: [provideRouter([]), kc.providers, provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Layout);
    const el: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    expect(el.querySelector('.user-sync-error .alert')).toBeNull();

    kc.loginAs();
    await fixture.whenStable();
    http
      .expectOne(CURRENT_USER_URL)
      .flush({ message: 'missing valid role' }, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    expect(el.querySelector('.user-sync-error .alert')?.textContent).toContain('error 403');

    kc.logOut();
    await fixture.whenStable();
    expect(el.querySelector('.user-sync-error .alert')).toBeNull();
  });
});

describe('LayoutComponent � nav items per role', () => {
  const navLabels = async (roles: string[]) => {
    const kc = new KeycloakTestController();
    kc.loginAs({ roles: roles });

    TestBed.configureTestingModule({
      imports: [Layout],
      providers: [provideRouter([]), kc.providers, provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Layout);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    return Array.from(el.querySelectorAll('.side-link')).map((l) => l.textContent?.trim());
  };

  it('shows coaches the dashboard and the classes they teach, above the courses', async () => {
    expect(await navLabels(['COACH'])).toEqual(['Dashboard', 'My Classes', 'Courses']);
  });

  it('shows students their class(es) above the courses, without the dashboard', async () => {
    expect(await navLabels(['STUDENT'])).toEqual(['My Class(es)', 'Courses']);
  });
});
