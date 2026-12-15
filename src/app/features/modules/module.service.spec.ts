import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  courseModuleUrl,
  ModuleService,
  MODULES_URL,
  moduleUrl,
  modulesUrl,
} from './module.service';
import { Module } from './module.model';

describe('ModuleService', () => {
  let service: ModuleService;
  let http: HttpTestingController;
  const module: Module = { id: 'm1', name: 'Java Fundamentals' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ModuleService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets all modules with GET /api/modules', () => {
    let result: Module[] | undefined;
    service.getModules().subscribe((r) => (result = r));

    const req = http.expectOne(MODULES_URL);
    expect(req.request.method).toBe('GET');
    req.flush([module]);
    expect(result).toEqual([module]);
  });

  it('gets the modules of a course with GET /api/courses/{courseId}/modules', () => {
    service.getModulesForCourse('c1').subscribe();

    const req = http.expectOne('/api/courses/c1/modules');
    expect(req.request.method).toBe('GET');
    req.flush([module]);
  });

  it('creates a module with POST /api/modules, optionally linked to a course', () => {
    let result: Module | undefined;
    service
      .createModule({ name: 'Java Fundamentals', courseId: 'c1' })
      .subscribe((r) => (result = r));

    const req = http.expectOne(MODULES_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Java Fundamentals', courseId: 'c1' });
    req.flush(module);
    expect(result).toEqual(module);
  });

  it('links a module to a course with PUT /api/courses/{courseId}/modules/{moduleId}', () => {
    service.linkToCourse('c1', 'm1').subscribe();

    const req = http.expectOne(courseModuleUrl('c1', 'm1'));
    expect(req.request.url).toBe(`${modulesUrl('c1')}/m1`);
    expect(req.request.method).toBe('PUT');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('unlinks a module from a course with DELETE /api/courses/{courseId}/modules/{moduleId}', () => {
    service.unlinkFromCourse('c1', 'm1').subscribe();

    const req = http.expectOne('/api/courses/c1/modules/m1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('gets one module with GET /api/modules/{id}', () => {
    let result: Module | undefined;
    service.getModule('m1').subscribe((r) => (result = r));

    const req = http.expectOne(moduleUrl('m1'));
    expect(req.request.method).toBe('GET');
    req.flush(module);
    expect(result).toEqual(module);
  });

  it('renames a module with PUT /api/modules/{id}', () => {
    let result: Module | undefined;
    service.updateModule('m1', { name: 'Java Advanced' }).subscribe((r) => (result = r));

    const req = http.expectOne('/api/modules/m1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'Java Advanced' });
    req.flush({ id: 'm1', name: 'Java Advanced' });
    expect(result).toEqual({ id: 'm1', name: 'Java Advanced' });
  });
});
