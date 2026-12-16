import { SubmoduleService } from '../submodules/submodule.service';
import { Submodule } from '../submodules/submodule.model';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { Dashboard } from './dashboard';
import { CourseService } from '../courses/course.service';
import { Course } from '../courses/course.model';
import { ModuleService } from '../modules/module.service';
import { Module } from '../modules/module.model';
import { CodelabService } from '../codelabs/codelab.service';
import { Codelab } from '../codelabs/codelab.model';
import { ClassesService } from '../classes/classes.service';
import { ClassGroup } from '../classes/classes.model';

describe('Dashboard', () => {
  let fixture: ComponentFixture<Dashboard>;
  let el: HTMLElement;

  const clean = (e: Element | null | undefined) => e?.textContent?.replace(/\s+/g, ' ').trim();
  const row = (title: string) =>
    Array.from(el.querySelectorAll('app-overview-row')).find((r) =>
      r.querySelector('h2')?.textContent?.includes(`// ${title}`),
    )!;
  const cards = (title: string) =>
    Array.from(row(title).querySelectorAll('.overview-row__item')).map(clean);

  const render = async ({
    courses = of([]),
    modules = of([]),
    submodules = of([]),
    codelabs = of([]),
    classes = of([]),
  }: {
    courses?: Observable<Course[]>;
    modules?: Observable<Module[]>;
    submodules?: Observable<Submodule[]>;
    codelabs?: Observable<Codelab[]>;
    classes?: Observable<ClassGroup[]>;
  } = {}) => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: CourseService, useValue: { getCourses: () => courses } },
        { provide: ModuleService, useValue: { getModules: () => modules } },
        { provide: SubmoduleService, useValue: { getSubmodules: () => submodules } },
        { provide: CodelabService, useValue: { getCodelabs: () => codelabs } },
        { provide: ClassesService, useValue: { getMyClasses: () => classes } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Dashboard);
    el = fixture.nativeElement;
    await fixture.whenStable();
  };

  it('has the five create buttons; only the ones the backend supports are enabled', async () => {
    await render();

    const actions = Array.from(el.querySelectorAll('.dashboard__actions > *'));
    expect(actions.map(clean)).toEqual([
      'Create class',
      'Create course',
      'Create module',
      'Create submodule',
      'Create codelab',
    ]);
    const links = el.querySelectorAll<HTMLAnchorElement>('.dashboard__actions a');
    expect(Array.from(links).map((a) => a.getAttribute('href'))).toEqual([
      '/classes/new',
      '/courses/new',
      '/modules/new',
      '/sub-modules/new',
      '/codelabs/new',
    ]);
    const disabled = el.querySelectorAll<HTMLButtonElement>('.dashboard__actions button:disabled');
    expect(disabled.length).toBe(0);
  });

  it('has a row for classes, courses, modules, submodules and codelabs', async () => {
    await render();

    const titles = Array.from(el.querySelectorAll('app-overview-row h2')).map(clean);
    expect(titles).toEqual([
      '// classes',
      '// courses',
      '// modules',
      '// submodules',
      '// codelabs',
    ]);
  });

  it('shows the classes the coach teaches, each linked to its page, and a link to all of them', async () => {
    await render({ classes: of([{ id: 'k1', name: 'JAVA_2026_09', courseId: null }]) });

    expect(cards('classes')).toEqual(['JAVA_2026_09', 'See all (1)']);
    const first = row('classes').querySelector('a.overview-row__item') as HTMLAnchorElement;
    expect(first.getAttribute('href')).toBe('/classes/k1');
    expect(row('classes').querySelector('.overview-row__see-all')?.getAttribute('href')).toBe(
      '/my-classes',
    );
  });

  it('shows 4 courses, each linked to its modules, and a link to all courses', async () => {
    const courses = ['A', 'B', 'C', 'D', 'E'].map((name, i) => ({ id: `${i}`, name }));
    await render({ courses: of(courses) });

    expect(cards('courses')).toEqual(['A', 'B', 'C', 'D', 'See all (5)']);
    const first = row('courses').querySelector('a.overview-row__item') as HTMLAnchorElement;
    expect(first.getAttribute('href')).toBe('/courses/0');
    expect(row('courses').querySelector('.overview-row__see-all')?.getAttribute('href')).toBe(
      '/courses',
    );
  });

  it('shows the modules and a link to all modules', async () => {
    await render({ modules: of([{ id: 'm1', name: 'Java Fundamentals' }]) });

    expect(cards('modules')).toEqual(['Java Fundamentals', 'See all (1)']);
    expect(row('modules').querySelector('.overview-row__see-all')?.getAttribute('href')).toBe(
      '/modules',
    );
  });

  it('shows the sub-modules, each linked to its page, and a link to all sub-modules', async () => {
    await render({ submodules: of([{ id: 's1', name: 'Collections' }]) });

    expect(cards('submodules')).toEqual(['Collections', 'See all (1)']);
    const first = row('submodules').querySelector('a.overview-row__item') as HTMLAnchorElement;
    expect(first.getAttribute('href')).toBe('/sub-modules/s1');
    expect(row('submodules').querySelector('.overview-row__see-all')?.getAttribute('href')).toBe(
      '/sub-modules',
    );
  });

  it('shows the codelabs, each linked to its detail page, and a link to all codelabs', async () => {
    await render({
      codelabs: of([{ id: 'cl1', name: 'Arrays', description: 'Practice arrays', url: null }]),
    });

    expect(cards('codelabs')).toEqual(['Arrays', 'See all (1)']);
    const first = row('codelabs').querySelector('a.overview-row__item') as HTMLAnchorElement;
    expect(first.getAttribute('href')).toBe('/codelabs/cl1');
    expect(row('codelabs').querySelector('.overview-row__see-all')?.getAttribute('href')).toBe(
      '/codelabs',
    );
  });

  it('given no courses, says so', async () => {
    await render();

    expect(clean(row('courses').querySelector('.overview-row__status'))).toBe(
      'There are no courses yet. Create the first one.',
    );
  });

  it('shows a loading message until the courses arrive', async () => {
    const courses$ = new Subject<Course[]>();
    await render({ courses: courses$ });
    expect(clean(row('courses').querySelector('.overview-row__status'))).toBe('Loading courses…');

    courses$.next([{ id: '1', name: 'Java Fundamentals' }]);
    await fixture.whenStable();

    expect(cards('courses')).toEqual(['Java Fundamentals', 'See all (1)']);
  });

  it('given the backend fails for one row, shows the error in that row only', async () => {
    await render({ modules: throwError(() => new HttpErrorResponse({ status: 0 })) });

    expect(clean(row('modules').querySelector('app-error-message'))).toContain(
      'Cannot reach the server.',
    );
    expect(row('courses').querySelector('app-error-message .alert')).toBeNull();
  });
});
