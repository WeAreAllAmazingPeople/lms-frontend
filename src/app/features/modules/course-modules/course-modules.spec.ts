import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CourseModules } from './course-modules';
import { modulesUrl } from '../module.service';
import { Module } from '../module.model';
import { COURSES_URL } from '../../courses/course.service';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';
import { provideRouter } from '@angular/router';
import { myCourseProgressUrl } from '../../progress/progress.service';
import { CourseProgress } from '../../progress/progress.model';
import { addExisting } from '../../../../testing/add-existing';

describe('CourseModules', () => {
  const courseId = 'course-1';
  const courseUrl = `${COURSES_URL}/${courseId}`;
  let fixture: ComponentFixture<CourseModules>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const items = () =>
    Array.from(el.querySelectorAll('.module-list__item')).map((e) => e.textContent?.trim());
  const moduleLinks = () =>
    Array.from(el.querySelectorAll<HTMLAnchorElement>('a.module-list__link')).map((a) => [
      a.textContent?.trim(),
      a.getAttribute('href'),
    ]);

  /** A student also loads their progress on the course (PRO-3). */
  const noProgress: CourseProgress = { done: 0, total: 0, modules: [] };
  const flushProgress = (progress: CourseProgress = noProgress) =>
    http.expectOne(myCourseProgressUrl(courseId)).flush(progress);
  const bars = () =>
    Array.from(el.querySelectorAll('[role="progressbar"]')).map((bar) => [
      bar.getAttribute('aria-label'),
      bar.getAttribute('aria-valuetext'),
    ]);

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
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toBe('Java Backend');
    expect(items()).toEqual(['Java Fundamentals', 'Spring Boot']);
    expect(el.querySelector('.course-modules__back a')?.getAttribute('href')).toBe('/courses');
  });

  it('says so when the course has no modules', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('This course has no modules yet.');
  });

  it('shows the backend error when the course does not exist', async () => {
    const notFound = { status: 404, statusText: 'Not Found' };
    http.expectOne(courseUrl).flush({ detail: 'Course not found' }, notFound);
    // forkJoin cancels the modules request as soon as the course request fails
    expect(http.expectOne(modulesUrl(courseId)).cancelled).toBe(true);
    await fixture.whenStable();

    expect(el.querySelector('.error-backend')?.textContent).toContain('Course not found');
  });

  it('shows coaches a link to edit the name of the course', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    await fixture.whenStable();

    const link = el.querySelector('a[href="/courses/course-1/edit"]');
    expect(link?.textContent?.trim()).toBe('Edit name');
  });

  it('lets coaches add an existing module and shows it', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    await fixture.whenStable();

    const spring = { id: 'm2', name: 'Spring Boot' };
    await addExisting(
      el,
      fixture,
      () => http.expectOne('/api/modules').flush([{ id: 'm1', name: 'Java Fundamentals' }, spring]),
      'm2',
    );
    const put = http.expectOne(`${modulesUrl(courseId)}/m2`);
    expect(put.request.method).toBe('PUT');
    put.flush(null);
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }, spring]);
    await fixture.whenStable();

    expect(items()).toEqual(['Java Fundamentals', 'Spring Boot']);
  });

  it('does not show students the edit link', async () => {
    TestBed.resetTestingModule();
    await render(['STUDENT']);
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    flushProgress();
    http.expectOne(modulesUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.querySelector('a[href="/courses/course-1/edit"]')).toBeNull();
    expect(el.querySelector('app-add-existing')).toBeNull();
  });

  it('shows coaches a link to edit the name of each module', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    await fixture.whenStable();

    const link = el.querySelector('a[href="/courses/course-1/modules/m1/edit"]');
    expect(link?.getAttribute('aria-label')).toBe('Edit name of Java Fundamentals');
  });

  it('does not show students the module edit links', async () => {
    TestBed.resetTestingModule();
    await render(['STUDENT']);
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    flushProgress();
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    await fixture.whenStable();

    expect(el.querySelector('.module-list__edit')).toBeNull();
  });

  it('links each module to its page within the course', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    await fixture.whenStable();

    expect(moduleLinks()).toEqual([['Java Fundamentals', '/courses/course-1/modules/m1']]);
  });

  it('lets students open the modules too: course -> module -> sub-module -> codelab', async () => {
    TestBed.resetTestingModule();
    await render(['STUDENT']);
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    flushProgress();
    http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
    await fixture.whenStable();

    expect(moduleLinks()).toEqual([['Java Fundamentals', '/courses/course-1/modules/m1']]);
  });

  it('no longer lists the sub-modules of the course: they open through their module', async () => {
    http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
    http.expectOne(modulesUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.textContent).not.toContain('// sub-modules');
  });

  describe('progress (PRO-3)', () => {
    it('shows students a progress bar under every module', async () => {
      TestBed.resetTestingModule();
      await render(['STUDENT']);
      http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
      flushProgress({
        done: 1,
        total: 3,
        modules: [{ moduleId: 'm1', done: 1, total: 3, submodules: [] }],
      });
      http.expectOne(modulesUrl(courseId)).flush([
        { id: 'm1', name: 'Java Fundamentals' },
        { id: 'm2', name: 'Spring Boot' },
      ]);
      await fixture.whenStable();

      expect(bars()).toEqual([
        ['Progress of Java Fundamentals', '33% completed'],
        ['Progress of Spring Boot', 'No codelabs yet'],
      ]);
    });

    it('shows coaches no progress bars', async () => {
      http.expectOne(courseUrl).flush({ id: courseId, name: 'Java Backend' });
      http.expectOne(modulesUrl(courseId)).flush([{ id: 'm1', name: 'Java Fundamentals' }]);
      await fixture.whenStable();

      expect(bars()).toEqual([]);
    });
  });
});
