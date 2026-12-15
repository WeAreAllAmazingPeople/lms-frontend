import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SubmoduleList } from './submodule-list';
import { SUBMODULES_URL, submodulesUrl } from '../submodule.service';
import { MODULES_URL } from '../../modules/module.service';

describe('SubmoduleList', () => {
  let fixture: ComponentFixture<SubmoduleList>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const names = () =>
    Array.from(el.querySelectorAll('.overview-page__item')).map((e) => e.textContent?.trim());
  const select = () => el.querySelector('select') as HTMLSelectElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmoduleList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SubmoduleList);
    el = fixture.nativeElement;
    await fixture.whenStable();

    http.expectOne(MODULES_URL).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    http.expectOne(SUBMODULES_URL).flush([
      { id: 's1', name: 'Collections' },
      { id: 's2', name: 'Object-Oriented Programming' },
    ]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('lists all sub-modules', () => {
    expect(names()).toEqual(['Collections', 'Object-Oriented Programming']);
  });

  it('links each sub-module to its own page', () => {
    const links = Array.from(el.querySelectorAll('.overview-page__item a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/sub-modules/s1',
      '/sub-modules/s2',
    ]);
  });

  it('filters on the name', async () => {
    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = '  OBJECT ';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(names()).toEqual(['Object-Oriented Programming']);
  });

  it('filters on a module by asking the backend for the sub-modules of that module', async () => {
    expect(Array.from(select().options).map((o) => o.text)).toEqual([
      'All modules',
      'Java Fundamentals',
    ]);

    select().value = 'm1';
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
    http.expectOne(submodulesUrl('m1')).flush([{ id: 's2', name: 'Object-Oriented Programming' }]);
    await fixture.whenStable();

    expect(names()).toEqual(['Object-Oriented Programming']);
  });

  it('says so when no sub-module matches the filter', async () => {
    select().value = 'm1';
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
    http.expectOne(submodulesUrl('m1')).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('No sub-modules match this filter.');
  });
});

describe('SubmoduleList without data', () => {
  let fixture: ComponentFixture<SubmoduleList>;
  let el: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmoduleList],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SubmoduleList);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('says so when there are no sub-modules at all', async () => {
    expect(el.textContent).toContain('Loading sub-modules…');

    http.expectOne(MODULES_URL).flush([]);
    http.expectOne(SUBMODULES_URL).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('There are no sub-modules yet.');
  });

  it('shows the backend error', async () => {
    http.expectOne(MODULES_URL).flush([]);
    http.expectOne(SUBMODULES_URL).flush(null, { status: 0, statusText: 'Unknown Error' });
    await fixture.whenStable();

    expect(el.querySelector('.overview-page__list')).toBeNull();
    expect(el.textContent).toContain('Cannot reach the server.');
  });
});
