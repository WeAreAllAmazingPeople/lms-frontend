import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CreateClass } from './create-class';
import { ClassesService } from '../classes.service';
import { CourseService } from '../../courses/course.service';

describe('CreateClass', () => {
  let fixture: ComponentFixture<CreateClass>;
  let el: HTMLElement;
  let createClass: ReturnType<typeof vi.fn>;
  let router: Router;

  const box = (selector: string) => el.querySelector(selector) as HTMLInputElement;
  const submitButton = () => el.querySelector('button[type="submit"]') as HTMLButtonElement;
  const text = (selector: string) =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  const type = (selector: string, value: string) => {
    box(selector).value = value;
    box(selector).dispatchEvent(new Event('input'));
  };

  /** Fills the three boxes of the name (topic, year, month), then submits. */
  const submitName = async (topic: string, year: string, month: string) => {
    type('.class-name-input__topic', topic);
    type('.class-name-input__year', year);
    type('.class-name-input__month', month);
    submitButton().click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    createClass = vi.fn().mockReturnValue(of({ id: '1', name: 'JAVA_2026_11' }));
    await TestBed.configureTestingModule({
      imports: [CreateClass],
      providers: [
        provideRouter([]),
        { provide: ClassesService, useValue: { createClass } },
        {
          provide: CourseService,
          useValue: { getCourses: () => of([{ id: 'c1', name: 'Java Backend' }]) },
        },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(CreateClass);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('given a valid name, when submitted, then saves the class and goes back to the dashboard', async () => {
    await submitName('JAVA', '2026', '11');

    expect(createClass).toHaveBeenCalledWith({ name: 'JAVA_2026_11', courseId: null });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('given a topic typed in lowercase, when submitted, then saves it in capitals', async () => {
    await submitName('java', '2026', '11');

    expect(box('.class-name-input__topic').value).toBe('JAVA');
    expect(createClass).toHaveBeenCalledWith({ name: 'JAVA_2026_11', courseId: null });
  });

  it('given an empty name, when submitted, then shows "required" and saves nothing', async () => {
    await submitName('', '', '');

    expect(createClass).not.toHaveBeenCalled();
    expect(text('.invalid-feedback')).toBe('This field is required.');
  });

  it.each([
    ['JAVA', '26', '11', 'year with 2 digits'],
    ['JAVA', '2026', '13', 'month 13'],
    ['JAVA', '2026', '00', 'month 00'],
    ['JAVA', '2026', '1', 'month with 1 digit'],
    ['', '2026', '11', 'no topic'],
    ['JAVA', '', '11', 'no year'],
    ['JAVA', '2026', '', 'no month'],
  ])(
    'given "%s_%s_%s" (%s), when submitted, then shows a format error and saves nothing',
    async (topic, year, month) => {
      await submitName(topic, year, month);

      expect(createClass).not.toHaveBeenCalled();
      expect(text('.invalid-feedback')).toBe('The format is not valid.');
    },
  );

  it('given an invalid name, when submitted, then shows the boxes in red', async () => {
    await submitName('JAVA', '2026', '13');

    expect(el.querySelectorAll('.class-name-input .is-invalid')).toHaveLength(3);
  });

  it('labels the first box with "Class name"', () => {
    expect(box('#class-name')).toBe(box('.class-name-input__topic'));
  });

  it('given the backend rejects the name, when submitted, then shows its message under the field', async () => {
    createClass.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: [{ field: 'name', message: 'Name must follow the format <TOPIC>_YYYY_MM' }],
          }),
      ),
    );

    await submitName('JAVA', '2026', '11');

    expect(text('.invalid-feedback')).toBe('Name must follow the format <TOPIC>_YYYY_MM');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('given the name already exists, when submitted, then shows the conflict under the field', async () => {
    createClass.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { field: null, message: 'A class-group with name JAVA_2026_11 already exists.' },
          }),
      ),
    );

    await submitName('JAVA', '2026', '11');

    expect(text('.invalid-feedback')).toBe('A class-group with name JAVA_2026_11 already exists.');
    expect(el.querySelector('.error-backend')).toBeNull();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('given the user is not a coach, when submitted, then shows the error and stays on the page', async () => {
    createClass.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));

    await submitName('JAVA', '2026', '11');

    expect(text('.error-backend')).toContain('You do not have permission to do this.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(submitButton().disabled).toBe(false);
  });

  it('has a cancel link back to the dashboard', () => {
    expect(el.querySelector('a.btn-outline-secondary')?.getAttribute('href')).toBe('/dashboard');
  });

  it('given a picked course, when submitted, then links the class to it', async () => {
    const select = el.querySelector('#class-course') as HTMLSelectElement;
    select.value = 'c1';
    select.dispatchEvent(new Event('change'));
    await submitName('JAVA', '2026', '11');

    expect(createClass).toHaveBeenCalledWith({ name: 'JAVA_2026_11', courseId: 'c1' });
  });

  it('lists the courses, with "no course yet" first', () => {
    const options = Array.from(el.querySelectorAll('#class-course option')).map((o) =>
      o.textContent?.trim(),
    );
    expect(options).toEqual(['No course yet – link it later', 'Java Backend']);
  });
});
