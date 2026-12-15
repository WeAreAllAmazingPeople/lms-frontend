import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CodelabDetail } from './codelab-detail';
import { codelabUrl, courseCodelabUrl } from '../codelab.service';
import { Codelab } from '../codelab.model';
import { AuthService } from '../../../core/auth/auth.service';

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

  const render = async (
    inputs: { codelabId: string; submoduleId?: string; courseId?: string },
    { coach = false } = {},
  ) => {
    await TestBed.configureTestingModule({
      imports: [CodelabDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        // The course route shows the discussion (CDD-2), which reads the role from AuthService.
        { provide: AuthService, useValue: { isCoach: () => coach } },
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
    });

    it('given a codelab without url, has no "Open codelab" button', async () => {
      http.expectOne(codelabUrl('cl1')).flush({ ...arrays, url: null });
      await fixture.whenStable();

      expect(el.querySelector('a.btn')).toBeNull();
    });

    it('links back to the list of all codelabs', async () => {
      http.expectOne(codelabUrl('cl1')).flush(arrays);
      await fixture.whenStable();

      expect(backHref()).toBe('/codelabs');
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
    });
  });

  describe('course route (/courses/:courseId/sub-modules/:submoduleId/codelabs/:codelabId)', () => {
    beforeEach(() => render({ codelabId: 'cl1', submoduleId: 's1', courseId: 'c1' }));

    it('loads the codelab with GET /api/courses/{courseId}/codelabs/{id}', async () => {
      const req = http.expectOne(courseCodelabUrl('c1', 'cl1'));
      expect(req.request.method).toBe('GET');
      req.flush(arrays);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Arrays');
    });

    it('links back to the sub-module within the course', async () => {
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();

      expect(backHref()).toBe('/courses/c1/sub-modules/s1');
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

  describe('edit button (COD-2)', () => {
    it('given a coach, links to the edit page of the codelab', async () => {
      await render({ codelabId: 'cl1' }, { coach: true });
      http.expectOne(codelabUrl('cl1')).flush(arrays);
      await fixture.whenStable();

      expect(editHref()).toBe('/codelabs/cl1/edit');
    });

    it('given a student, shows no edit button', async () => {
      await render({ codelabId: 'cl1', courseId: 'c1' });
      http.expectOne(courseCodelabUrl('c1', 'cl1')).flush(arrays);
      await fixture.whenStable();

      expect(editHref()).toBeUndefined();
    });
  });
});
