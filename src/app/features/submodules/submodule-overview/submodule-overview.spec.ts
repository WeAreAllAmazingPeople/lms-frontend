import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SubmoduleOverview } from './submodule-overview';
import { courseSubmoduleUrl, submoduleUrl } from '../submodule.service';
import { courseSubmoduleCodelabsUrl, submoduleCodelabsUrl } from '../../codelabs/codelab.service';
import { Codelab } from '../../codelabs/codelab.model';
import { AuthService } from '../../../core/auth/auth.service';
import { myCourseProgressUrl } from '../../progress/progress.service';
import { CourseProgress } from '../../progress/progress.model';
import { addExisting } from '../../../../testing/add-existing';

describe('SubmoduleOverview', () => {
  let fixture: ComponentFixture<SubmoduleOverview>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const oop = { id: 's1', name: 'Object-Oriented Programming' };
  const codelabs: Codelab[] = [
    { id: 'cl1', name: 'Classes', description: 'Write a class', url: null },
    { id: 'cl2', name: 'Interfaces', description: 'Write an interface', url: null },
  ];

  const codelabLinks = () =>
    Array.from(el.querySelectorAll<HTMLAnchorElement>('.codelab-list__item')).map((a) => [
      a.textContent?.trim(),
      a.getAttribute('href'),
    ]);

  /** Without `courseId` the coach route is simulated, with it the course route. */
  const render = async (
    inputs: { submoduleId: string; courseId?: string; moduleId?: string },
    { student = false } = {},
  ) => {
    await TestBed.configureTestingModule({
      imports: [SubmoduleOverview],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        // Only a student loads their progress (PRO-1); the other tests run as a coach.
        { provide: AuthService, useValue: { isStudent: () => student, isCoach: () => !student } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SubmoduleOverview);
    fixture.componentRef.setInput('submoduleId', inputs.submoduleId);
    if (inputs.courseId) {
      fixture.componentRef.setInput('courseId', inputs.courseId);
    }
    if (inputs.moduleId) {
      fixture.componentRef.setInput('moduleId', inputs.moduleId);
    }
    el = fixture.nativeElement;
    fixture.detectChanges(); // runs ngOnInit
  };

  afterEach(() => http.verify());

  describe('coach route (/sub-modules/:submoduleId)', () => {
    beforeEach(() => render({ submoduleId: 's1' }));

    it('lets a coach add an existing codelab and shows it', async () => {
      http.expectOne(submoduleUrl('s1')).flush(oop);
      http.expectOne(submoduleCodelabsUrl('s1')).flush([codelabs[0]]);
      await fixture.whenStable();

      await addExisting(el, fixture, () => http.expectOne('/api/codelabs').flush(codelabs), 'cl2');
      const put = http.expectOne(`${submoduleCodelabsUrl('s1')}/cl2`);
      expect(put.request.method).toBe('PUT');
      put.flush(null);
      http.expectOne(submoduleCodelabsUrl('s1')).flush(codelabs);
      await fixture.whenStable();

      expect(codelabLinks().map(([name]) => name)).toEqual(['Classes', 'Interfaces']);
    });

    it('loads the sub-module with GET /api/submodules/{id} and shows its name', async () => {
      expect(el.textContent).toContain('Loading sub-module…');

      const req = http.expectOne(submoduleUrl('s1'));
      expect(req.request.method).toBe('GET');
      req.flush(oop);
      http.expectOne(submoduleCodelabsUrl('s1')).flush([]);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Object-Oriented Programming');
      expect(el.textContent).toContain('// codelabs');
    });

    it('lists the codelabs of GET /api/submodules/{id}/codelabs, each linked to its detail', async () => {
      http.expectOne(submoduleUrl('s1')).flush(oop);
      const req = http.expectOne(submoduleCodelabsUrl('s1'));
      expect(req.request.method).toBe('GET');
      req.flush(codelabs);
      await fixture.whenStable();

      expect(codelabLinks()).toEqual([
        ['Classes', '/sub-modules/s1/codelabs/cl1'],
        ['Interfaces', '/sub-modules/s1/codelabs/cl2'],
      ]);
    });

    it('given a sub-module without codelabs, says so', async () => {
      http.expectOne(submoduleUrl('s1')).flush(oop);
      http.expectOne(submoduleCodelabsUrl('s1')).flush([]);
      await fixture.whenStable();

      expect(el.textContent).toContain('This sub-module has no codelabs yet.');
    });

    it('given the codelabs fail to load, shows the error but keeps the sub-module', async () => {
      http.expectOne(submoduleUrl('s1')).flush(oop);
      http
        .expectOne(submoduleCodelabsUrl('s1'))
        .flush({ detail: 'Something broke' }, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Object-Oriented Programming');
      expect(el.querySelector('app-error-message')).not.toBeNull();
      expect(el.querySelector('.codelab-list')).toBeNull();
    });

    it('links back to the list of all sub-modules', async () => {
      http.expectOne(submoduleUrl('s1')).flush(oop);
      http.expectOne(submoduleCodelabsUrl('s1')).flush([]);
      await fixture.whenStable();

      const back = el.querySelector('.submodule-overview__back a');
      expect(back?.getAttribute('href')).toBe('/sub-modules');
    });

    it('shows the backend error when the sub-module does not exist', async () => {
      http
        .expectOne(submoduleUrl('s1'))
        .flush({ detail: 'Submodule not found' }, { status: 404, statusText: 'Not Found' });
      http
        .expectOne(submoduleCodelabsUrl('s1'))
        .flush({ detail: 'Submodule not found' }, { status: 404, statusText: 'Not Found' });
      await fixture.whenStable();

      expect(el.querySelector('.error-backend')?.textContent).toContain('Submodule not found');
      expect(el.querySelector('h1')).toBeNull();
    });
  });

  describe('course route (/courses/:courseId/modules/:moduleId/sub-modules/:submoduleId)', () => {
    beforeEach(() => render({ submoduleId: 's1', courseId: 'c1', moduleId: 'm1' }));

    it('loads the sub-module with GET /api/courses/{courseId}/submodules/{id}', async () => {
      const req = http.expectOne(courseSubmoduleUrl('c1', 's1'));
      expect(req.request.method).toBe('GET');
      req.flush(oop);
      http.expectOne(courseSubmoduleCodelabsUrl('c1', 's1')).flush([]);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Object-Oriented Programming');
    });

    it('lists the codelabs of the course sub-module, each linked to its detail in the course', async () => {
      http.expectOne(courseSubmoduleUrl('c1', 's1')).flush(oop);
      const req = http.expectOne(courseSubmoduleCodelabsUrl('c1', 's1'));
      expect(req.request.method).toBe('GET');
      req.flush(codelabs);
      await fixture.whenStable();

      expect(codelabLinks()).toEqual([
        ['Classes', '/courses/c1/modules/m1/sub-modules/s1/codelabs/cl1'],
        ['Interfaces', '/courses/c1/modules/m1/sub-modules/s1/codelabs/cl2'],
      ]);
    });

    it('links back to the module within the course', async () => {
      http.expectOne(courseSubmoduleUrl('c1', 's1')).flush(oop);
      http.expectOne(courseSubmoduleCodelabsUrl('c1', 's1')).flush([]);
      await fixture.whenStable();

      const back = el.querySelector('.submodule-overview__back a');
      expect(back?.getAttribute('href')).toBe('/courses/c1/modules/m1');
    });

    it('shows the backend error when the student may not see the course', async () => {
      http
        .expectOne(courseSubmoduleUrl('c1', 's1'))
        .flush({ detail: 'Not enrolled' }, { status: 403, statusText: 'Forbidden' });
      http
        .expectOne(courseSubmoduleCodelabsUrl('c1', 's1'))
        .flush({ detail: 'Not enrolled' }, { status: 403, statusText: 'Forbidden' });
      await fixture.whenStable();

      expect(el.querySelector('app-error-message')).not.toBeNull();
      expect(el.querySelector('h1')).toBeNull();
    });
  });

  describe('progress of a student (PRO-1)', () => {
    const progress: CourseProgress = {
      done: 1,
      total: 2,
      modules: [
        {
          moduleId: 'm1',
          done: 1,
          total: 2,
          submodules: [
            {
              submoduleId: 's1',
              done: 1,
              total: 2,
              codelabs: [
                { codelabId: 'cl1', status: 'DONE' },
                { codelabId: 'cl2', status: 'FEEDBACK_NEEDED' },
              ],
            },
          ],
        },
      ],
    };
    const statuses = () =>
      Array.from(el.querySelectorAll('.codelab-list__status')).map((s) => s.textContent?.trim());
    const doneItems = () => el.querySelectorAll('.codelab-list__item--done');

    it('shows the status under every codelab and marks the done ones green', async () => {
      await render({ submoduleId: 's1', courseId: 'c1', moduleId: 'm1' }, { student: true });
      http.expectOne(courseSubmoduleUrl('c1', 's1')).flush(oop);
      http.expectOne(courseSubmoduleCodelabsUrl('c1', 's1')).flush(codelabs);
      const req = http.expectOne(myCourseProgressUrl('c1'));
      expect(req.request.method).toBe('GET');
      req.flush(progress);
      await fixture.whenStable();

      expect(statuses()).toEqual(['Done', 'Feedback needed']);
      expect(doneItems()).toHaveLength(1);
      expect(doneItems()[0].textContent).toContain('Classes');
    });

    it('given a coach, loads no progress and shows no status', async () => {
      await render({ submoduleId: 's1', courseId: 'c1', moduleId: 'm1' });
      http.expectOne(courseSubmoduleUrl('c1', 's1')).flush(oop);
      http.expectOne(courseSubmoduleCodelabsUrl('c1', 's1')).flush(codelabs);
      await fixture.whenStable();

      expect(statuses()).toEqual([]);
    });
  });
});
