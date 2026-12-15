import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CodelabService } from './codelab.service';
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

  afterEach(() => http.verify());

  it('gets the codelabs of a course with GET /api/courses/{courseId}/codelabs', () => {
    let result: Codelab[] | undefined;
    service.getCodelabsForCourse('c1').subscribe((r) => (result = r));

    const req = http.expectOne('/api/courses/c1/codelabs');
    expect(req.request.method).toBe('GET');
    req.flush([codelab]);
    expect(result).toEqual([codelab]);
  });
});
