import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Profile } from './profile';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;
  let el: HTMLElement;
  let kc: KeycloakTestController;

  const text = (selector: string) =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const details = () =>
    Array.from(el.querySelectorAll('.profile__details dt, .profile__details dd')).map((e) =>
      e.textContent?.trim(),
    );

  beforeEach(async () => {
    kc = new KeycloakTestController();
    kc.loginAs({ displayName: 'Jane Doe', roles: ['student'] });
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [kc.providers, provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Profile);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows who is logged in', () => {
    expect(text('.profile__status')).toBe('Logged in as student Jane Doe');
    expect(details()).toEqual(['Name', 'Jane Doe', 'Email', 'jane@example.com', 'Role', 'student']);
  });

  it('logs out', () => {
    (el.querySelector('.profile__actions button') as HTMLButtonElement).click();
    expect(kc.keycloak.logout).toHaveBeenCalled();
  });

  it('has an edit link to the edit profile page', () => {
    expect(el.querySelector('a.btn')?.getAttribute('href')).toBe('/profile/edit');
  });

  it('links to my classes', () => {
    const link = el.querySelector('a[href="/my-classes"]');
    expect(link?.textContent?.trim()).toBe('My Class(es)');
  });
});
