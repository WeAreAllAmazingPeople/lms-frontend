import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { codelabProgressUrl, myCourseProgressUrl, ProgressService } from './progress.service';
import { CodelabProgress, CourseProgress } from './progress.model';

describe('ProgressService', () => {
  let service: ProgressService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProgressService);
    http = TestBed.inject(HttpTestingController);
  });

  // Fails the test if a request was sent that no test expected.
  afterEach(() => http.verify());

  it('builds the progress URLs', () => {
    expect(myCourseProgressUrl('c1')).toBe('/api/courses/c1/progress/me');
    expect(codelabProgressUrl('c1', 'cl1')).toBe('/api/courses/c1/codelabs/cl1/progress');
  });

  it('gets the progress on a course with GET /api/courses/{courseId}/progress/me', () => {
    const progress: CourseProgress = { done: 0, total: 0, modules: [] };
    let result: CourseProgress | undefined;

    service.getMyCourseProgress('c1').subscribe((p) => (result = p));
    const req = http.expectOne('/api/courses/c1/progress/me');
    req.flush(progress);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual(progress);
  });

  it('saves a status with PUT /api/courses/{courseId}/codelabs/{codelabId}/progress', () => {
    const saved: CodelabProgress = {
      codelabId: 'cl1',
      status: 'DONE',
      updatedAt: '2026-12-15T13:00:00Z',
    };
    let result: CodelabProgress | undefined;

    service.updateStatus('c1', 'cl1', 'DONE').subscribe((p) => (result = p));
    const req = http.expectOne('/api/courses/c1/codelabs/cl1/progress');
    req.flush(saved);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ status: 'DONE' });
    expect(result).toEqual(saved);
  });
});
