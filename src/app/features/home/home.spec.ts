import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Home } from './home';
import { provideRouter } from '@angular/router';
import { KeycloakTestController } from '../../../testing/keycloak-mock';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let el: HTMLElement;
  let kc: KeycloakTestController;

  beforeEach(async () => {
    kc = new KeycloakTestController();
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), kc.providers],
    }).compileComponents();
    fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('creates', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the hero title', () => {
    expect(el.querySelector('h1')?.textContent).toContain('Learning that works for everyone');
  });

  it('renders three feature cards', () => {
    expect(el.querySelectorAll('.features .card').length).toBe(3);
  });

  it('has sections for students and coaches', () => {
    const titles = Array.from(el.querySelectorAll('.role h2')).map((h) => h.textContent);
    expect(titles).toEqual(['For students', 'For coaches']);
  });

  const links = () => Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  it('invites visitors to log in or register', () => {
    expect(links()).toEqual(['/login', '/register']);
  });

  it('sends students to their classes', async () => {
    kc.loginAs({ displayName: 'Jane Doe', roles: ['student'] });
    await fixture.whenStable();
    expect(el.querySelector('.hero__lead')?.textContent).toContain('Welcome back, Jane Doe.');
    expect(links()).toEqual(['/my-classes', '/courses']);
  });

  it('sends coaches to the dashboard and their classes', async () => {
    kc.loginAs({ roles: ['coach'] });
    await fixture.whenStable();
    expect(links()).toEqual(['/dashboard', '/my-classes']);
  });
});
