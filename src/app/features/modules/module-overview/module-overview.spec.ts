import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ModuleOverview } from './module-overview';
import { moduleUrl } from '../module.service';
import { submodulesUrl } from '../../submodules/submodule.service';
import { Submodule } from '../../submodules/submodule.model';

describe('ModuleOverview', () => {
  const moduleId = 'm1';
  let fixture: ComponentFixture<ModuleOverview>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const items = () =>
    Array.from(el.querySelectorAll('.module-list__item')).map((e) => e.textContent?.trim());

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModuleOverview],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ModuleOverview);
    // In the app the router fills this input from ':moduleId'; in a test we set it ourselves.
    fixture.componentRef.setInput('moduleId', moduleId);
    el = fixture.nativeElement;
    fixture.detectChanges(); // runs ngOnInit, which sends both requests
  });

  afterEach(() => http.verify());

  it('shows the module name and all its sub-modules', async () => {
    expect(el.textContent).toContain('Loading sub-modules…');

    const submodules: Submodule[] = [
      { id: 's1', name: 'Object-Oriented Programming' },
      { id: 's2', name: 'Collections' },
    ];
    http.expectOne(moduleUrl(moduleId)).flush({ id: moduleId, name: 'Java Fundamentals' });
    const req = http.expectOne(submodulesUrl(moduleId));
    expect(req.request.method).toBe('GET');
    req.flush(submodules);
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toBe('Java Fundamentals');
    expect(items()).toEqual(['Object-Oriented Programming', 'Collections']);
  });

  it('links each sub-module to its own page', async () => {
    http.expectOne(moduleUrl(moduleId)).flush({ id: moduleId, name: 'Java Fundamentals' });
    http.expectOne(submodulesUrl(moduleId)).flush([{ id: 's1', name: 'Collections' }]);
    await fixture.whenStable();

    const link = el.querySelector('.module-list__item a');
    expect(link?.getAttribute('href')).toBe('/sub-modules/s1');
  });

  it('says so when the module has no sub-modules', async () => {
    http.expectOne(moduleUrl(moduleId)).flush({ id: moduleId, name: 'Java Fundamentals' });
    http.expectOne(submodulesUrl(moduleId)).flush([]);
    await fixture.whenStable();

    expect(items()).toEqual([]);
    expect(el.textContent).toContain('This module has no sub-modules yet.');
  });

  it('links the create button to the create sub-module page of this module (SUB-1)', async () => {
    http.expectOne(moduleUrl(moduleId)).flush({ id: moduleId, name: 'Java Fundamentals' });
    http.expectOne(submodulesUrl(moduleId)).flush([]);
    await fixture.whenStable();

    const button = el.querySelector('a.btn-primary') as HTMLAnchorElement;
    expect(button.textContent).toContain('Create sub-module');
    expect(button.getAttribute('href')).toBe('/modules/m1/sub-modules/new');
  });

  it('shows an error and no list when the module does not exist', async () => {
    http
      .expectOne(moduleUrl(moduleId))
      .flush({ detail: 'Module not found' }, { status: 404, statusText: 'Not Found' });
    // forkJoin cancels the other request once one fails.
    http.match(submodulesUrl(moduleId));
    await fixture.whenStable();

    expect(el.querySelector('app-error-message')).not.toBeNull();
    expect(el.querySelector('.module-list')).toBeNull();
    expect(el.textContent).not.toContain('Loading sub-modules…');
  });
});
