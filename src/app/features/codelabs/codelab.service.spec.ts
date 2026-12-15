import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  CodelabService,
  CODELABS_URL,
  codelabClassGroupsUrl,
  codelabUrl,
  courseCodelabUrl,
  courseSubmoduleCodelabsUrl,
  submoduleCodelabsUrl,
} from './codelab.service';
import { Codelab } from './codelab.model';

describe('CodelabService', () => {
  let service: CodelabService;
  let http: HttpTestingController;
  const codelab: Codelab = { id: 'cl1', name: 'Arrays', description: 'Practice arrays', url: null };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CodelabService);
    http = TestBed.inject(HttpTestingController);
  });

  // Fails the test if a request was sent that no test expected.
  afterEach(() => http.verify());

  it('builds the codelab URLs', () => {
    expect(codelabUrl('cl1')).toBe('/api/codelabs/cl1');
    expect(codelabClassGroupsUrl('cl1')).toBe('/api/codelabs/cl1/class-groups');
    expect(submoduleCodelabsUrl('s1')).toBe('/api/submodules/s1/codelabs');
    expect(courseSubmoduleCodelabsUrl('c1', 's1')).toBe('/api/courses/c1/codelabs?submoduleId=s1');
    expect(courseCodelabUrl('c1', 'cl1')).toBe('/api/courses/c1/codelabs/cl1');
  });

  it('gets all codelabs with GET /api/codelabs', () => {
    let result: Codelab[] | undefined;
    service.getCodelabs().subscribe((c) => (result = c));

    const req = http.expectOne(CODELABS_URL);
    expect(req.request.method).toBe('GET');
    req.flush([codelab]);
    expect(result).toEqual([codelab]);
  });

  it('gets the classes that follow a codelab with GET /api/codelabs/{id}/class-groups', () => {
    let result: unknown;

    service.getClassesForCodelab('cl1').subscribe((r) => (result = r));
    const req = http.expectOne('/api/codelabs/cl1/class-groups');
    req.flush([{ id: 'k1', name: 'JAVA_2026_11' }]);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual([{ id: 'k1', name: 'JAVA_2026_11' }]);
  });

  it('gets the codelabs of a course with GET /api/courses/{courseId}/codelabs', () => {
    let result: Codelab[] | undefined;
    service.getCodelabsForCourse('c1').subscribe((r) => (result = r));

    const req = http.expectOne('/api/courses/c1/codelabs');
    expect(req.request.method).toBe('GET');
    req.flush([codelab]);
    expect(result).toEqual([codelab]);
  });

  it('gets one codelab with GET /api/codelabs/{id}', () => {
    let result: Codelab | undefined;
    service.getCodelab('cl1').subscribe((c) => (result = c));

    const req = http.expectOne(codelabUrl('cl1'));
    expect(req.request.method).toBe('GET');
    req.flush(codelab);
    expect(result).toEqual(codelab);
  });

  it('gets the codelabs of a sub-module, of a course sub-module and one codelab of a course', () => {
    service.getCodelabsForSubmodule('s1').subscribe();
    service.getCodelabsForCourseSubmodule('c1', 's1').subscribe();
    service.getCodelabForCourse('c1', 'cl1').subscribe();

    for (const url of [
      submoduleCodelabsUrl('s1'),
      courseSubmoduleCodelabsUrl('c1', 's1'),
      courseCodelabUrl('c1', 'cl1'),
    ]) {
      const req = http.expectOne(url);
      expect(req.request.method).toBe('GET');
      req.flush([]);
    }
  });

  it('updates a codelab with PUT /api/codelabs/{id}', () => {
    const request = { name: 'Arrays', description: 'Practice arrays', url: null };
    service.updateCodelab('cl1', request).subscribe();

    const req = http.expectOne(codelabUrl('cl1'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(codelab);
  });
});
