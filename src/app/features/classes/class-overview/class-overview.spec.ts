import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ClassOverview } from './class-overview';
import { ClassGroupOverview } from '../classes.model';
import { CLASSES_URL } from '../classes.service';

describe('ClassOverview', () => {
  const classId = 'class-1';
  const url = `${CLASSES_URL}/${classId}`;
  let fixture: ComponentFixture<ClassOverview>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const overview: ClassGroupOverview = {
    id: classId,
    name: 'JAVA_2026_09',
    coaches: [{ id: 'c1', displayName: 'Ada', email: 'ada@lms.test' }],
    students: [
      { id: 's1', displayName: 'Bob', email: 'bob@lms.test' },
      { id: 's2', displayName: 'Chloé', email: 'chloe@lms.test' },
    ],
  };
  const names = (list: 'coaches' | 'students') =>
    Array.from(el.querySelectorAll(`.member-list--${list} .member-list__name`)).map((e) =>
      e.textContent?.trim(),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClassOverview],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClassOverview);
    fixture.componentRef.setInput('classId', classId);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the class name, its coaches and its students', async () => {
    expect(el.textContent).toContain('Loading the class…');

    http.expectOne(url).flush(overview);
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toBe('JAVA_2026_09');
    expect(names('coaches')).toEqual(['Ada']);
    expect(names('students')).toEqual(['Bob', 'Chloé']);
  });

  it('says so when the class has no students yet', async () => {
    http.expectOne(url).flush({ ...overview, students: [] });
    await fixture.whenStable();

    expect(el.textContent).toContain('No students in this class yet.');
  });

  it('loads the new class when the classId changes', async () => {
    http.expectOne(url).flush(overview);
    await fixture.whenStable();

    fixture.componentRef.setInput('classId', 'class-2');
    fixture.detectChanges();
    http
      .expectOne(`${CLASSES_URL}/class-2`)
      .flush({ ...overview, id: 'class-2', name: 'PYTHON_2027_01' });
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toBe('PYTHON_2027_01');
  });

  it('links back to my classes', () => {
    http.expectOne(url).flush(overview);
    expect(el.querySelector('.class-overview__back')?.getAttribute('href')).toBe('/my-classes');
  });

  it('shows an error when the user is not a member of the class', async () => {
    http.expectOne(url).flush(null, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();

    expect(el.textContent).toContain('You do not have permission to do this.');
  });
});
