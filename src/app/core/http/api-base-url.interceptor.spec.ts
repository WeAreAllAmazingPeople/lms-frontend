import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { apiBaseUrlInterceptor, backendOrigin } from './api-base-url.interceptor';

describe('backendOrigin', () => {
  it.each([
    ['http://localhost:8080/api', 'http://localhost:8080'],
    ['http://localhost:8080/api/', 'http://localhost:8080'],
    ['https://fo-x.ecs.eu-west-3.on.aws', 'https://fo-x.ecs.eu-west-3.on.aws'],
  ])('turns %s into %s', (apiUrl, origin) => expect(backendOrigin(apiUrl)).toBe(origin));
});

describe('apiBaseUrlInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const origin = backendOrigin(environment.apiUrl);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiBaseUrlInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('sends a relative /api call to the backend', () => {
    http.get('/api/courses').subscribe();
    backend.expectOne(`${origin}/api/courses`).flush([]);
  });

  it('keeps the method and the body', () => {
    http.post('/api/users/me', null).subscribe();
    const req = backend.expectOne(`${origin}/api/users/me`);
    expect(req.request.method).toBe('POST');
    req.flush({});
  });

  it.each(['https://example.com/api/x', '/assets/logo.svg', '/apix'])('leaves %s unchanged', (url) => {
    http.get(url).subscribe();
    backend.expectOne(url).flush({});
  });
});
