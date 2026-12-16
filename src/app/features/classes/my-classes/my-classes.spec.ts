import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MyClasses } from './my-classes';
import { ClassGroup } from '../classes.model';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { myCourseProgressUrl } from '../../progress/progress.service';

describe('MyClasses', () => {
  let fixture: ComponentFixture<MyClasses>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const java: ClassGroup = { id: '1', name: 'JAVA_2026_09', courseId: null };
  const dotnet: ClassGroup = { id: '2', name: 'DOTNET_2026_09', courseId: null };

  const myClasses = () =>
    Array.from(el.querySelectorAll('.my-classes__name, .my-classes__empty')).map((e) =>
      e.textContent?.trim(),
    );
  const bars = () =>
    Array.from(el.querySelectorAll('[role="progressbar"]')).map((bar) => [
      bar.getAttribute('aria-label'),
      bar.getAttribute('aria-valuetext'),
    ]);
  const options = () => Array.from(el.querySelectorAll('option')).map((o) => o.textContent?.trim());
  const select = () => el.querySelector('select') as HTMLSelectElement;
  const joinButton = () => el.querySelector('button[type="submit"]') as HTMLButtonElement;

  async function render(mine: ClassGroup[], all: ClassGroup[]) {
    http.expectOne('/api/class-groups/mine').flush(mine);
    http.expectOne('/api/class-groups').flush(all);
    await fixture.whenStable();
  }

  async function choose(id: string) {
    select().value = id;
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyClasses],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { isCoach: () => false } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MyClasses);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows my classes and only offers the classes I am not in yet', async () => {
    await render([java], [java, dotnet]);

    expect(myClasses()).toEqual(['JAVA_2026_09']);
    expect(options()).toEqual(['Choose a class…', 'DOTNET_2026_09']);
  });

  it('says so when I am not in a class yet', async () => {
    await render([], [java]);

    expect(myClasses()).toEqual(["You're not in a class yet. Pick one below to join it."]);
  });

  it('joins the chosen class and shows it in my classes', async () => {
    await render([], [java]);
    expect(joinButton().disabled).toBe(true);

    await choose('1');
    joinButton().click();
    const join = http.expectOne('/api/class-groups/1/enrollments');
    expect(join.request.method).toBe('POST');
    join.flush({ id: 'e1', classGroup: java });
    http.expectOne('/api/class-groups/mine').flush([java]);
    await fixture.whenStable();

    expect(myClasses()).toEqual(['JAVA_2026_09']);
    expect(select().value).toBe('');
  });

  it('shows the backend message when joining fails', async () => {
    await render([], [java]);

    await choose('1');
    joinButton().click();
    http
      .expectOne('/api/class-groups/1/enrollments')
      .flush([{ field: null, message: 'You are already enrolled in this class.' }], {
        status: 409,
        statusText: 'Conflict',
      });
    await fixture.whenStable();

    expect(el.querySelector('.error-backend')?.textContent).toContain(
      'You are already enrolled in this class.',
    );
  });

  it('links each of my classes to its overview', async () => {
    await render([java], [java, dotnet]);

    const link = el.querySelector('.my-classes__link');
    expect(link?.getAttribute('href')).toBe('/classes/1');
  });

  describe('progress (PRO-4)', () => {
    const javaMorning: ClassGroup = { id: '1', name: 'JAVA_2026_09_AM', courseId: 'c1' };
    const javaEvening: ClassGroup = { id: '2', name: 'JAVA_2026_09_PM', courseId: 'c1' };
    const spring: ClassGroup = { id: '3', name: 'SPRING_2026_10', courseId: 'c2' };
    const noCourse: ClassGroup = { id: '4', name: 'DOTNET_2026_09', courseId: null };

    it('shows the progress of the course of every class, loading each course once', async () => {
      await render([javaMorning, javaEvening, noCourse], []);

      const req = http.expectOne(myCourseProgressUrl('c1'));
      expect(req.request.method).toBe('GET');
      req.flush({ done: 1, total: 3, modules: [] });
      await fixture.whenStable();

      expect(bars()).toEqual([
        ['Progress of JAVA_2026_09_AM', '33% completed'],
        ['Progress of JAVA_2026_09_PM', '33% completed'],
      ]);
      expect(el.querySelector('.my-classes__no-course')?.textContent?.trim()).toBe(
        'No course linked yet',
      );
    });

    it('still shows the other bars when the progress of one course fails to load', async () => {
      await render([javaMorning, spring], []);

      http.expectOne(myCourseProgressUrl('c1')).flush({ done: 2, total: 2, modules: [] });
      http
        .expectOne(myCourseProgressUrl('c2'))
        .flush({ detail: 'Server error' }, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(bars()).toEqual([['Progress of JAVA_2026_09_AM', '100% completed']]);
      expect(myClasses()).toEqual(['JAVA_2026_09_AM', 'SPRING_2026_10']);
    });
  });
});

describe('MyClasses for a coach', () => {
  it('shows the classes the coach teaches with a create button, without joining or progress', async () => {
    await TestBed.configureTestingModule({
      imports: [MyClasses],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { isCoach: () => true } },
      ],
    }).compileComponents();
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MyClasses);
    const el: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();

    http.expectOne('/api/class-groups/mine').flush([{ id: '1', name: 'JAVA', courseId: 'c1' }]);
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('My Classes');
    expect(el.querySelector('a[href="/classes/new"]')).not.toBeNull();
    expect(el.querySelector('.my-classes__join')).toBeNull();
    expect(el.querySelector('.my-classes__name')?.textContent?.trim()).toBe('JAVA');
    http.verify(); // no progress requests for a coach
  });
});
