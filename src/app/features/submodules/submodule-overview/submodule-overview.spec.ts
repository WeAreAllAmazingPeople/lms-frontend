import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SubmoduleOverview } from './submodule-overview';
import { courseSubmoduleUrl, submoduleUrl } from '../submodule.service';

describe('SubmoduleOverview', () => {
  let fixture: ComponentFixture<SubmoduleOverview>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const oop = { id: 's1', name: 'Object-Oriented Programming' };

  /** Without `courseId` the coach route is simulated, with it the course route. */
  const render = async (inputs: { submoduleId: string; courseId?: string }) => {
    await TestBed.configureTestingModule({
      imports: [SubmoduleOverview],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SubmoduleOverview);
    fixture.componentRef.setInput('submoduleId', inputs.submoduleId);
    if (inputs.courseId) {
      fixture.componentRef.setInput('courseId', inputs.courseId);
    }
    el = fixture.nativeElement;
    fixture.detectChanges(); // runs ngOnInit
  };

  afterEach(() => http.verify());

  describe('coach route (/sub-modules/:submoduleId)', () => {
    beforeEach(() => render({ submoduleId: 's1' }));

    it('loads the sub-module with GET /api/submodules/{id} and shows its name', async () => {
      expect(el.textContent).toContain('Loading sub-module…');

      const req = http.expectOne(submoduleUrl('s1'));
      expect(req.request.method).toBe('GET');
      req.flush(oop);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Object-Oriented Programming');
      expect(el.textContent).toContain('// codelabs');
    });

    it('links back to the list of all sub-modules', async () => {
      http.expectOne(submoduleUrl('s1')).flush(oop);
      await fixture.whenStable();

      const back = el.querySelector('.submodule-overview__back a');
      expect(back?.getAttribute('href')).toBe('/sub-modules');
    });

    it('shows the backend error when the sub-module does not exist', async () => {
      http
        .expectOne(submoduleUrl('s1'))
        .flush({ detail: 'Submodule not found' }, { status: 404, statusText: 'Not Found' });
      await fixture.whenStable();

      expect(el.querySelector('.error-backend')?.textContent).toContain('Submodule not found');
      expect(el.querySelector('h1')).toBeNull();
    });
  });

  describe('course route (/courses/:courseId/sub-modules/:submoduleId)', () => {
    beforeEach(() => render({ submoduleId: 's1', courseId: 'c1' }));

    it('loads the sub-module with GET /api/courses/{courseId}/submodules/{id}', async () => {
      const req = http.expectOne(courseSubmoduleUrl('c1', 's1'));
      expect(req.request.method).toBe('GET');
      req.flush(oop);
      await fixture.whenStable();

      expect(el.querySelector('h1')?.textContent).toBe('Object-Oriented Programming');
    });

    it('links back to the course', async () => {
      http.expectOne(courseSubmoduleUrl('c1', 's1')).flush(oop);
      await fixture.whenStable();

      const back = el.querySelector('.submodule-overview__back a');
      expect(back?.getAttribute('href')).toBe('/courses/c1');
    });

    it('shows the backend error when the sub-module is not part of the course', async () => {
      http
        .expectOne(courseSubmoduleUrl('c1', 's1'))
        .flush({ detail: 'Submodule not found' }, { status: 404, statusText: 'Not Found' });
      await fixture.whenStable();

      expect(el.querySelector('.error-backend')?.textContent).toContain('Submodule not found');
      expect(el.querySelector('h1')).toBeNull();
    });

    it('shows the backend error when the student may not see the course', async () => {
      http
        .expectOne(courseSubmoduleUrl('c1', 's1'))
        .flush({ detail: 'Not enrolled' }, { status: 403, statusText: 'Forbidden' });
      await fixture.whenStable();

      expect(el.querySelector('app-error-message')).not.toBeNull();
      expect(el.querySelector('h1')).toBeNull();
    });
  });
});
