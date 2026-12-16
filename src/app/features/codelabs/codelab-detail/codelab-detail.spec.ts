import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CodelabDetail } from './codelab-detail';
import { codelabClassGroupsUrl, codelabUrl, courseCodelabUrl } from '../codelab.service';
import { Codelab } from '../codelab.model';
import { AuthService } from '../../../core/auth/auth.service';
import { courseClassGroupsUrl } from '../../courses/course.service';
import { myCourseProgressUrl } from '../../progress/progress.service';
import { CourseProgress } from '../../progress/progress.model';

describe('CodelabDetail', () => {
  let fixture: ComponentFixture<CodelabDetail>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const arrays: Codelab = {
    id: 'cl1',
    name: 'Arrays',
    description: 'Practice arrays',
    url: 'https://example.com/arrays',
  };

  const backHref = () => el.querySelector('.codelab-detail__back a')?.getAttribute('href');

  const editHref = () => el.querySelector('.codelab-detail__edit')?.getAttribute('href');

  /**
   * Once the codelab is shown, the discussion (CDD-2) asks for the classes it can show: on the coach
   * routes all classes that follow the codelab, through a course the classes of that course.
   */
  const flushCodelabClasses = () => http.expectOne(codelabClassGroupsUrl('cl1')).flush([]);

  /** Through a course, a student's status on the codelab (PRO-1) is loaded from their course progress. */
  const progressWith = (status: string): CourseProgress =>
    ({
      done: status === 'DONE' ? 1 : 0,
      total: 1,
      modules: [
        {
          moduleId: 'm1',
          done: 0,
          total: 1,
          submodules: [
            { submoduleId: 's1', done: 0, total: 1, codelabs: [{ codelabId: 'cl1', status }] },
          ],
        },
      ],
    }) as CourseProgress;
  const flushProgress = (status = 'NOT_STARTED') =>
    http.expectOne(myCourseProgressUrl('c1')).flush(progressWith(status));

  const render = async (
    inputs: {
      codelabId: string;
      submoduleId?: string;
      courseId?: string;
      moduleId?: string;
    },
    { coach = false } = {},
  ) => {
    await TestBed.configureTestingModule({
      imports: [CodelabDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        // The course route shows the discussion (CDD-2), which reads the role from AuthService.
        { provide: AuthService, useValue: { isCoach: () => coach, isStudent: () => !coach } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CodelabDetail);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    el = fixture.nativeElement;
    fixture.detectChanges(); // runs ngOnInit
  };

  afterEach(() => http.verify());

  describe('coach route (/codelabs/:codelabId)', () => {
    beforeEach(() => render({ codelabId: 'cl1' }));

    it('loads the codelab with GET /api/codelabs/{id} and shows its details', async () => {
      expect(el.textContent).toContain('Loading codelab…');

      const req = http.expectOne(codelabUrl('cl1'));
      expect(req.request.method).toBe('GET');
      req.flush(arrays);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Arrays');
      expect(el.querySelector('.codelab-detail__description')?.textContent).toBe('Practice arrays');
      const open = el.querySelector<HTMLAnchorElement>('a.btn');
      expect(open?.getAttribute('href')).toBe('https://example.com/arrays');
      expect(open?.getAttribute('target')).toBe('_blank');
      expect(open?.getAttribute('rel')).toContain('noopener');
      expect(el.textContent).toContain('// discussion');
      flushCodelabClasses();
    });

    it('shows the discussion of every class that follows the codelab (coach without course)', async () => {
      http.expectOne(codelabUrl('cl1')).flush(arrays);
      await fixture.whenStable();

      const req = http.expectOne(codelabClassGroupsUrl('cl1'));
      expect(req.request.method).toBe('GET');
      req.flush([]);
      await fixture.whenStable();

      expect(el.textContent).toContain('No class follows a course with this codelab yet');
    });

    it('given a codelab without url, has no "Open codelab" button', async () => {
      http.expectOne(codelabUrl('cl1')).flush({ ...arrays, url: null });
      await fixture.whenStable();

      expect(el.querySelector('a.btn')).toBeNull();
      flushCodelabClasses();
    });

    it('links back to the list of all codelabs', async () => {
      http.expectOne(codelabUrl('cl1')).flush(arrays);
      await fixture.whenStable();

      expect(backHref()).toBe('/codelabs');
      flushCodelabClasses();
    });

    it('shows the backend error when the codelab does not exist', async () => {
      http
        .expectOne(codelabUrl('cl1'))
        .flush({ detail: 'Codelab not found' }, { status: 404, statusText: 'Not Found' });
      await fixture.whenStable();

      expect(el.querySelector('.error-backend')?.textContent).toContain('Codelab not found');
      expect(el.querySelector('h1')).toBeNull();
    });
  });

  describe('coach route from a sub-module (/sub-modules/:submoduleId/codelabs/:codelabId)', () => {
    beforeEach(() => render({ codelabId: 'cl1', submoduleId: 's1' }));

    it('loads the codelab from the library and links back to the sub-module', async () => {
      http.expectOne(codelabUrl('cl1')).flush(arrays);
      await fixture.whenStable();

      expect(backHref()).toBe('/sub-modules/s1');
      flushCodelabClasses();
    });
  });

  describe('course route (/courses/:courseId/modules/:moduleId/sub-modules/:submoduleId/codelabs/:codelabId)', () => {
    beforeEach(() =>
      render({ codelabId: 'cl1', submoduleId: 's1', courseId: 'c1', moduleId: 'm1' }),
    );

    it('loads the codelab with GET /api/courses/{courseId}/codelabs/{id}', async () => {
      const req = http.expectOne(courseCodelabUrl('c1', 'cl1'));
      expect(req.request.method).toBe('GET');
      req.flush(arrays);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Arrays');
      // Once the codelab is shown, the discussion (CDD-2) asks which classes follow the course.
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);
      flushProgress();
    });

    it('links back to the sub-module within the module of the course', async () => {
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();

      expect(backHref()).toBe('/courses/c1/modules/m1/sub-modules/s1');
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);
      flushProgress();
    });

    it('shows the backend error when the student may not see the course', async () => {
      http
        .expectOne(courseCodelabUrl('c1', 'cl1'))
        .flush({ detail: 'Not enrolled' }, { status: 403, statusText: 'Forbidden' });
      await fixture.whenStable();

      expect(el.querySelector('app-error-message')).not.toBeNull();
      expect(el.querySelector('h1')).toBeNull();
    });
  });

  describe('course codelab overview route (/courses/:courseId/codelabs/:codelabId)', () => {
    beforeEach(() => render({ codelabId: 'cl1', courseId: 'c1' }));

    it('loads the codelab of the course and links back to the codelabs of the course', async () => {
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Arrays');
      expect(backHref()).toBe('/courses/c1/codelabs');
      // The discussion shows the classes of this course.
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);
      flushProgress();
    });
  });

  describe('edit button (COD-2)', () => {
    it('given a coach, links to the edit page of the codelab', async () => {
      await render({ codelabId: 'cl1' }, { coach: true });
      http.expectOne(codelabUrl('cl1')).flush(arrays);
      await fixture.whenStable();

      expect(editHref()).toBe('/codelabs/cl1/edit');
      flushCodelabClasses();
    });

    it('given a student, shows no edit button', async () => {
      await render({ codelabId: 'cl1', courseId: 'c1' });
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();

      expect(editHref()).toBeUndefined();
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);
      flushProgress();
    });
  });

  describe('progress (PRO-1)', () => {
    const page = () => el.querySelector('.codelab-detail') as HTMLElement;

    it('given a student on a course route, shows their status and a green border when done', async () => {
      await render({ codelabId: 'cl1', courseId: 'c1' });
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);
      flushProgress('DONE');
      await fixture.whenStable();

      expect(el.querySelector('app-codelab-status')).not.toBeNull();
      expect(page().classList).toContain('codelab-detail--done');
    });

    it('given a student whose codelab is not done, shows no green border', async () => {
      await render({ codelabId: 'cl1', courseId: 'c1' });
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);
      flushProgress('BUSY');
      await fixture.whenStable();

      expect(page().classList).not.toContain('codelab-detail--done');
    });

    it('given a coach on a course route, shows no status', async () => {
      await render({ codelabId: 'cl1', courseId: 'c1' }, { coach: true });
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();
      http.expectOne(courseClassGroupsUrl('c1')).flush([]);

      expect(el.querySelector('app-codelab-status')).toBeNull();
    });
  });
});
