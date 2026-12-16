import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MyClasses } from './my-classes';
import { ClassGroup } from '../classes.model';
import {provideRouter} from '@angular/router';
import {AuthService} from '../../../core/auth/auth.service';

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
        { provide: AuthService, useValue: { isCoach: () => false }}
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

    expect(myClasses()).toEqual(["You're not in a class yet."]);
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
});
