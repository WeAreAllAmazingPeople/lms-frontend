import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { COURSES_URL, courseClassGroupsUrl, CourseService } from './course.service';
import { Course } from './course.model';

describe('CourseService', () => {
  let service: CourseService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CourseService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets all courses with GET /api/courses', () => {
    const courses: Course[] = [{ id: '1', name: 'Java Fundamentals' }];
    let result: Course[] | undefined;

    service.getCourses().subscribe((r) => (result = r));
    const req = http.expectOne(COURSES_URL);
    req.flush(courses);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual(courses);
  });

  it('gets one course with GET /api/courses/{id}', () => {
    let result: Course | undefined;

    service.getCourse('1').subscribe((r) => (result = r));
    const req = http.expectOne(`${COURSES_URL}/1`);
    req.flush({ id: '1', name: 'Java Fundamentals' });

    expect(req.request.method).toBe('GET');
    expect(result).toEqual({ id: '1', name: 'Java Fundamentals' });
  });

  it('creates a course with POST /api/courses', () => {
    let result: Course | undefined;

    service.createCourse({ name: 'Java Fundamentals' }).subscribe((r) => (result = r));
    const req = http.expectOne(COURSES_URL);
    req.flush({ id: '1', name: 'Java Fundamentals' });

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Java Fundamentals' });
    expect(result).toEqual({ id: '1', name: 'Java Fundamentals' });
  });

  it('renames a course with PUT /api/courses/{id}', () => {
    let result: Course | undefined;

    service.updateCourse('1', { name: 'Java Advanced' }).subscribe((r) => (result = r));
    const req = http.expectOne(`${COURSES_URL}/1`);
    req.flush({ id: '1', name: 'Java Advanced' });

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'Java Advanced' });
    expect(result).toEqual({ id: '1', name: 'Java Advanced' });
  });

  it('gets the classes that follow a course with GET /api/courses/{id}/class-groups', () => {
    let result: unknown;

    service.getClassesForCourse('c 1').subscribe((r) => (result = r));
    // Een spatie in het id test meteen dat encodeURIComponent gebruikt wordt (' ' -> '%20').
    const req = http.expectOne('/api/courses/c%201/class-groups');
    req.flush([{ id: 'k1', name: 'JAVA_2026_11' }]);

    expect(courseClassGroupsUrl('c 1')).toBe('/api/courses/c%201/class-groups');
    expect(req.request.method).toBe('GET');
    expect(result).toEqual([{ id: 'k1', name: 'JAVA_2026_11' }]);
  });
});
