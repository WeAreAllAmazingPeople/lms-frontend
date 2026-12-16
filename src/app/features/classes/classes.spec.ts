import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CLASSES_URL, ClassesService, MY_CLASSES_URL } from './classes.service';
import { ClassGroup, ClassGroupOverview } from './classes.model';

describe('ClassesService', () => {
  let service: ClassesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClassesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('calls the same URL as the backend controller', () => {
    // Literal on purpose: if someone changes CLASSES_URL by mistake, this test fails.
    expect(CLASSES_URL).toBe('/api/class-groups');
    expect(MY_CLASSES_URL).toBe('/api/class-groups/mine');
  });

  it('creates a class with POST /api/class-groups', () => {
    const created: ClassGroup = { id: '1', name: 'JAVA_2026_11', courseId: null };
    let result: ClassGroup | undefined;

    service.createClass({ name: 'JAVA_2026_11' }).subscribe((r) => (result = r));
    const req = http.expectOne('/api/class-groups');
    req.flush(created);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'JAVA_2026_11' });
    expect(result).toEqual(created);
  });

  it('gets all classes with GET /api/class-groups', () => {
    const classes: ClassGroup[] = [{ id: '1', name: 'JAVA_2026_11', courseId: null }];
    let result: ClassGroup[] | undefined;

    service.getAllClasses().subscribe((r) => (result = r));
    const req = http.expectOne('/api/class-groups');
    req.flush(classes);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual(classes);
  });

  it('gets my classes with GET /api/class-groups/mine', () => {
    const classes: ClassGroup[] = [{ id: '1', name: 'JAVA_2026_11', courseId: null }];
    let result: ClassGroup[] | undefined;

    service.getMyClasses().subscribe((r) => (result = r));
    const req = http.expectOne('/api/class-groups/mine');
    req.flush(classes);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual(classes);
  });

  it('joins a class with POST /api/class-groups/{id}/enrollments', () => {
    service.joinClass('1').subscribe();
    const req = http.expectOne('/api/class-groups/1/enrollments');
    req.flush({ id: 'e1', classGroup: { id: '1', name: 'JAVA_2026_11', courseId: null } });

    expect(req.request.method).toBe('POST');
  });

  it('gets the overview of a class with GET /api/class-groups/{id}', () => {
    const overview: ClassGroupOverview = {
      id: '1',
      name: 'JAVA_2026_09',
      coaches: [],
      students: [],
    };
    let result: ClassGroupOverview | undefined;

    service.getClassOverview('1').subscribe((r) => (result = r));
    const req = http.expectOne('/api/class-groups/1');
    req.flush(overview);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual(overview);
  });
});
