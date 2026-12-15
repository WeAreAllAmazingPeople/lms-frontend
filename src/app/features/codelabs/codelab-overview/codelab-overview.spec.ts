import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CodelabOverview } from './codelab-overview';
import { courseCodelabsUrl } from '../codelab.service';
import { Codelab } from '../codelab.model';
import { COURSES_URL } from '../../courses/course.service';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';

describe('CodelabOverview', () => {
  const courseId = 'course-1';
  const courseUrl = `${COURSES_URL}/${courseId}`;
  let fixture: ComponentFixture<CodelabOverview>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const codelabs: Codelab[] = [
    { id: 'cl1', name: 'Arrays', description: 'Practice arrays', url: null },
    { id: 'cl2', name: 'Streams', description: 'Practice streams', url: null },
  ];
  const names = () =>
    Array.from(el.querySelectorAll('.codelab-list__item')).map((e) => e.textContent?.trim());

  beforeEach(async () => {
    const kc = new KeycloakTestController();
    kc.loginAs({ roles: ['STUDENT'] });
    await TestBed.configureTestingModule({
      imports: [CodelabOverview],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), kc.providers],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CodelabOverview);
    fixture.componentRef.setInput('courseId', courseId);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the course name and all its codelabs, each linked to its detail', async () => {
    expect(el.textContent).toContain('Loading codelabs…');

    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(courseCodelabsUrl(courseId)).flush(codelabs);
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toBe('Java Backend');
    expect(names()).toEqual(['Arrays', 'Streams']);
    expect(el.querySelector('.codelab-list__item')?.getAttribute('href')).toBe(
      '/courses/course-1/codelabs/cl1',
    );
  });

  it('says so when the course has no codelabs', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(courseCodelabsUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('This course has no codelabs yet.');
  });

  it('given a student who is not enrolled in the course, shows the permission error', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http
      .expectOne(courseCodelabsUrl(courseId))
      .flush(null, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();

    expect(el.querySelector('.error-backend')?.textContent).toContain(
      'You do not have permission to do this.',
    );
    expect(el.querySelector('.codelab-list')).toBeNull();
  });

  it('links back to the course', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(courseCodelabsUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.querySelector('.codelab-overview__back')?.getAttribute('href')).toBe(
      '/courses/course-1',
    );
  });
});
