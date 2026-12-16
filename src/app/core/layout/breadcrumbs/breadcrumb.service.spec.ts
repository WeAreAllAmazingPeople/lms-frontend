import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { BreadcrumbService, parseTrail, UNKNOWN_NAME } from './breadcrumb.service';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';

@Component({ template: '' })
class DummyPage {}

describe('parseTrail', () => {
  it('has no steps on the home page', () => {
    expect(parseTrail('/')).toEqual([]);
  });

  it('names fixed pages and drops query params and fragments', () => {
    expect(parseTrail('/profile/edit?x=1#top')).toEqual([
      { label: 'Profile', link: '/profile' },
      { label: 'Edit', link: '/profile/edit' },
    ]);
  });

  it('follows a codelab down a course, passing the course to every item below it', () => {
    expect(parseTrail('/courses/c1/modules/m1/sub-modules/s1/codelabs/x1')).toEqual([
      { label: 'Courses', link: '/courses' },
      { ref: { kind: 'course', id: 'c1', courseId: null }, link: '/courses/c1' },
      { ref: { kind: 'module', id: 'm1', courseId: 'c1' }, link: '/courses/c1/modules/m1' },
      {
        ref: { kind: 'submodule', id: 's1', courseId: 'c1' },
        link: '/courses/c1/modules/m1/sub-modules/s1',
      },
      {
        ref: { kind: 'codelab', id: 'x1', courseId: 'c1' },
        link: '/courses/c1/modules/m1/sub-modules/s1/codelabs/x1',
      },
    ]);
  });

  it('shows the codelab overview of a course as a step of its own', () => {
    expect(parseTrail('/courses/c1/codelabs').at(-1)).toEqual({
      label: 'Codelabs',
      link: '/courses/c1/codelabs',
    });
  });

  it('does not look up "new" as an item', () => {
    expect(parseTrail('/modules/m1/sub-modules/new')).toEqual([
      { label: 'Modules', link: '/modules' },
      { ref: { kind: 'module', id: 'm1', courseId: null }, link: '/modules/m1' },
      { label: 'New', link: '/modules/m1/sub-modules/new' },
    ]);
  });

  it('puts a class under My Classes', () => {
    expect(parseTrail('/classes/k1')).toEqual([
      { label: 'My Classes', link: '/my-classes' },
      { ref: { kind: 'class', id: 'k1', courseId: null }, link: '/classes/k1' },
    ]);
  });
});

describe('BreadcrumbService', () => {
  let service: BreadcrumbService;
  let router: Router;
  let http: HttpTestingController;
  let kc: KeycloakTestController;

  beforeEach(() => {
    kc = new KeycloakTestController();
    kc.loginAs({ roles: ['student'] });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: DummyPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        kc.providers,
      ],
    });
    service = TestBed.inject(BreadcrumbService);
    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
  });

  const go = async (url: string) => {
    await router.navigateByUrl(url);
    TestBed.tick();
  };

  it('loads the names of the items in the url through their course, once', async () => {
    await go('/courses/c1/modules/m1');
    expect(service.crumbs().map((c) => c.label)).toEqual(['Courses', UNKNOWN_NAME, UNKNOWN_NAME]);

    http.expectOne('/api/courses/c1').flush({ id: 'c1', name: 'Java' });
    http.expectOne('/api/courses/c1/modules/m1').flush({ id: 'm1', name: 'Basics' });
    expect(service.crumbs()).toEqual([
      { label: 'Courses', link: '/courses' },
      { label: 'Java', link: '/courses/c1' },
      { label: 'Basics', link: null },
    ]);

    await go('/courses/c1');
    http.expectNone('/api/courses/c1');
    expect(service.crumbs().at(-1)).toEqual({ label: 'Java', link: null });
    http.verify();
  });

  it('loads items outside a course from the library, and classes from their overview', async () => {
    await go('/sub-modules/s1/codelabs/x1');
    http.expectOne('/api/submodules/s1').flush({ id: 's1', name: 'Collections' });
    http.expectOne('/api/codelabs/x1').flush({ id: 'x1', name: 'Arrays' });
    await go('/modules/m1');
    http.expectOne('/api/modules/m1').flush({ id: 'm1', name: 'Basics' });
    await go('/courses/c1/codelabs/x1');
    http.expectOne('/api/courses/c1').flush({ id: 'c1', name: 'Java' });
    http.expectOne('/api/courses/c1/codelabs/x1').flush({ id: 'x1', name: 'Arrays' });
    await go('/courses/c1/modules/m1/sub-modules/s1');
    http.expectOne('/api/courses/c1/modules/m1').flush({ id: 'm1', name: 'Basics' });
    http.expectOne('/api/courses/c1/submodules/s1').flush({ id: 's1', name: 'Collections' });
    await go('/classes/k1');
    http
      .expectOne('/api/class-groups/k1')
      .flush({ id: 'k1', name: 'JAVA', coaches: [], students: [] });

    expect(service.crumbs()).toEqual([
      { label: 'My Class(es)', link: '/my-classes' },
      { label: 'JAVA', link: null },
    ]);
    http.verify();
  });

  it('keeps the placeholder when a name fails to load, and loads names again after an edit', async () => {
    await go('/courses/c1/edit');
    http.expectOne('/api/courses/c1').flush(null, { status: 404, statusText: 'Not Found' });
    expect(service.crumbs()[1].label).toBe(UNKNOWN_NAME);

    await go('/courses/c1');
    http.expectOne('/api/courses/c1').flush({ id: 'c1', name: 'Java 2' });
    expect(service.crumbs()[1].label).toBe('Java 2');
  });
});
