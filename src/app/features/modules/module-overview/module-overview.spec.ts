import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { myCourseProgressUrl } from '../../progress/progress.service';
import { ModuleOverview } from './module-overview';
import { courseModuleUrl, moduleUrl } from '../module.service';
import { courseModuleSubmodulesUrl, submodulesUrl } from '../../submodules/submodule.service';
import { Submodule } from '../../submodules/submodule.model';
import { addExisting } from '../../../../testing/add-existing';

describe('ModuleOverview', () => {
  const moduleId = 'm1';
  let fixture: ComponentFixture<ModuleOverview>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const items = () =>
    Array.from(el.querySelectorAll('.module-list__item')).map((e) => e.textContent?.trim());

  const backHref = () => el.querySelector('.course-modules__back a')?.getAttribute('href');

  /** Without `courseId` the coach's library route is simulated, with it the course route. */
  const render = async (courseId?: string, { student = false } = {}) => {
    await TestBed.configureTestingModule({
      imports: [ModuleOverview],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        // Only a student loads their progress (PRO-2); the other tests run as a coach.
        { provide: AuthService, useValue: { isStudent: () => student, isCoach: () => !student } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ModuleOverview);
    // In the app the router fills these inputs from the route; in a test we set them ourselves.
    fixture.componentRef.setInput('moduleId', moduleId);
    if (courseId) {
      fixture.componentRef.setInput('courseId', courseId);
    }
    el = fixture.nativeElement;
    fixture.detectChanges(); // runs ngOnInit, which sends both requests
  };

  afterEach(() => http.verify());

  describe('library route (/modules/:moduleId)', () => {
    beforeEach(() => render());

    it('lets a coach add an existing submodule and shows it', async () => {
      const oop = { id: 's1', name: 'OOP' };
      const collections = { id: 's2', name: 'Collections' };
      http.expectOne(moduleUrl(moduleId)).flush({ id: moduleId, name: 'Java Fundamentals' });
      http.expectOne(submodulesUrl(moduleId)).flush([oop]);
      await fixture.whenStable();

      await addExisting(
        el,
        fixture,
        () => http.expectOne('/api/submodules').flush([oop, collections]),
        's2',
      );
      const put = http.expectOne(`${submodulesUrl(moduleId)}/s2`);
      expect(put.request.method).toBe('PUT');
      put.flush(null);
      http.expectOne(submodulesUrl(moduleId)).flush([oop, collections]);
      await fixture.whenStable();

      expect(el.querySelectorAll('.module-list__link').length).toBe(2);
    });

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
    it('links back to the module library', async () => {
      http.expectOne(moduleUrl(moduleId)).flush({ id: moduleId, name: 'Java Fundamentals' });
      http.expectOne(submodulesUrl(moduleId)).flush([]);
      await fixture.whenStable();

      expect(backHref()).toBe('/modules');
    });
  });

  describe('course route (/courses/:courseId/modules/:moduleId)', () => {
    beforeEach(() => render('c1'));

    it('loads the module and its sub-modules within the course', async () => {
      const moduleReq = http.expectOne(courseModuleUrl('c1', moduleId));
      expect(moduleReq.request.method).toBe('GET');
      moduleReq.flush({ id: moduleId, name: 'Java Fundamentals' });
      const submodulesReq = http.expectOne(courseModuleSubmodulesUrl('c1', moduleId));
      expect(submodulesReq.request.method).toBe('GET');
      submodulesReq.flush([{ id: 's1', name: 'Collections' }]);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Java Fundamentals');
      expect(items()).toEqual(['Collections']);
    });

    it('links each sub-module to its page within the course and module', async () => {
      http
        .expectOne(courseModuleUrl('c1', moduleId))
        .flush({ id: moduleId, name: 'Java Fundamentals' });
      http
        .expectOne(courseModuleSubmodulesUrl('c1', moduleId))
        .flush([{ id: 's1', name: 'Collections' }]);
      await fixture.whenStable();

      const link = el.querySelector('.module-list__item a');
      expect(link?.getAttribute('href')).toBe('/courses/c1/modules/m1/sub-modules/s1');
    });

    it('links back to the course and has no create button', async () => {
      http
        .expectOne(courseModuleUrl('c1', moduleId))
        .flush({ id: moduleId, name: 'Java Fundamentals' });
      http.expectOne(courseModuleSubmodulesUrl('c1', moduleId)).flush([]);
      await fixture.whenStable();

      expect(backHref()).toBe('/courses/c1');
      expect(el.querySelector('a.btn-primary')).toBeNull();
    });
  });

  describe('progress (PRO-2)', () => {
    const bars = () =>
      Array.from(el.querySelectorAll('[role="progressbar"]')).map((bar) => [
        bar.getAttribute('aria-label'),
        bar.getAttribute('aria-valuetext'),
      ]);
    const flushPage = () => {
      http
        .expectOne(courseModuleUrl('c1', moduleId))
        .flush({ id: moduleId, name: 'Java Fundamentals' });
      http.expectOne(courseModuleSubmodulesUrl('c1', moduleId)).flush([
        { id: 's1', name: 'Collections' },
        { id: 's2', name: 'Streams' },
      ]);
    };

    it('shows a student a progress bar under every sub-module', async () => {
      await render('c1', { student: true });
      flushPage();
      const req = http.expectOne(myCourseProgressUrl('c1'));
      expect(req.request.method).toBe('GET');
      req.flush({
        done: 2,
        total: 3,
        modules: [
          {
            moduleId,
            done: 2,
            total: 3,
            submodules: [
              { submoduleId: 's1', done: 2, total: 2, codelabs: [] },
              { submoduleId: 's2', done: 0, total: 1, codelabs: [] },
            ],
          },
        ],
      });
      await fixture.whenStable();

      expect(bars()).toEqual([
        ['Progress of Collections', '100% completed'],
        ['Progress of Streams', '0% completed'],
      ]);
    });

    it('given a coach, loads no progress and shows no bars', async () => {
      await render('c1');
      flushPage();
      await fixture.whenStable();

      expect(bars()).toEqual([]);
    });
  });
});
