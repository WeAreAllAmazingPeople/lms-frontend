import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CourseModules } from './course-modules';
import { modulesUrl } from '../module.service';
import { Module } from '../module.model';
import { COURSES_URL } from '../../courses/course.service';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';
import { provideRouter } from '@angular/router';
import { courseSubmodulesUrl } from '../../submodules/submodule.service';

describe('CourseModules', () => {
  const courseId = 'course-1';
  const courseUrl = `${COURSES_URL}/${courseId}`;
  let fixture: ComponentFixture<CourseModules>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const items = () =>
    Array.from(el.querySelectorAll('.module-list__item'))
      .filter((e) => !e.querySelector('.bi-folder2-open'))
      .map((e) => e.textContent?.trim());
  const submoduleLinks = () =>
    Array.from(el.querySelectorAll<HTMLAnchorElement>('.module-list__item a.module-list__link'))
      .filter((a) => a.closest('li')?.querySelector('.bi-folder2-open'))
      .map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
  /** The sub-modules request of the course; most tests answer it with an empty list. */
  const flushSubmodules = (submodules: { id: string; name: string }[] = []) =>
    http.expectOne(courseSubmodulesUrl(courseId)).flush(submodules);

  const render = async (roles: string[]) => {
    const kc = new KeycloakTestController();
    kc.loginAs({ roles });
    await TestBed.configureTestingModule({
      imports: [CourseModules],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), kc.providers],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CourseModules);
    fixture.componentRef.setInput('courseId', courseId);
    el = fixture.nativeElement;
    fixture.detectChanges();
  };

  beforeEach(() => render(['COACH']));

  afterEach(() => http.verify());

  it('shows the course name and all its modules', async () => {
    expect(el.textContent).toContain('Loading modules…');

    const modules: Module[] = [
      { id: 'm1', name: 'Java Fundamentals' },
      { id: 'm2', name: 'Spring Boot' },
    ];
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    const req = http.expectOne(modulesUrl(courseId));
    expect(req.request.method).toBe('GET');
    req.flush(modules);
    flushSubmodules();
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toBe('Java Backend');
    expect(items()).toEqual(['Java Fundamentals', 'Spring Boot']);
  });

  it('says so when the course has no modules', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    flushSubmodules();
    await fixture.whenStable();

    expect(el.textContent).toContain('This course has no modules yet.');
  });

  it('shows the backend error when the course does not exist', async () => {
    const notFound = { status: 404, statusText: 'Not Found' };
    http.expectOne(courseUrl).flush({ detail: 'Course not found' }, notFound);
    // forkJoin cancels the modules request as soon as the course request fails
    expect(http.expectOne(modulesUrl(courseId)).cancelled).toBe(true);
    expect(http.expectOne(courseSubmodulesUrl(courseId)).cancelled).toBe(true);
    await fixture.whenStable();

    expect(el.querySelector('.error-backend')?.textContent).toContain('Course not found');
  });

  it('shows coaches a link to edit the name of the course', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    flushSubmodules();
    await fixture.whenStable();

    const link = el.querySelector('a[href="/courses/course-1/edit"]');
    expect(link?.textContent?.trim()).toBe('Edit name');
  });

  it('does not show students the edit link', async () => {
    TestBed.resetTestingModule();
    await render(['STUDENT']);
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    flushSubmodules();
    await fixture.whenStable();

    expect(el.querySelector('a[href="/courses/course-1/edit"]')).toBeNull();
  });

  it('shows coaches a link to edit the name of each module', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    flushSubmodules();
    await fixture.whenStable();

    const link = el.querySelector('a[href="/courses/course-1/modules/m1/edit"]');
    expect(link?.getAttribute('aria-label')).toBe('Edit name of Java Fundamentals');
  });

  it('does not show students the module edit links', async () => {
    TestBed.resetTestingModule();
    await render(['STUDENT']);
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    flushSubmodules();
    await fixture.whenStable();

    expect(el.querySelector('.module-list__edit')).toBeNull();
  });

  it('shows the sub-modules of the course, each linked through the course', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    flushSubmodules([{ id: 's1', name: 'Collections' }]);
    await fixture.whenStable();

    expect(submoduleLinks()).toEqual([['Collections', '/courses/course-1/sub-modules/s1']]);
  });

  it('lets students open the sub-modules too', async () => {
    TestBed.resetTestingModule();
    await render(['STUDENT']);
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    flushSubmodules([{ id: 's1', name: 'Collections' }]);
    await fixture.whenStable();

    expect(submoduleLinks()).toEqual([['Collections', '/courses/course-1/sub-modules/s1']]);
  });

  it('says so when the course has no sub-modules', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    flushSubmodules();
    await fixture.whenStable();

    expect(el.textContent).toContain('This course has no sub-modules yet.');
  });
});
