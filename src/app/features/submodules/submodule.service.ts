import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { moduleUrl } from '../modules/module.service';
import { CreateSubmoduleRequest, Submodule } from './submodule.model';

/** The sub-module library: all sub-modules, linked to a module or not. */
export const SUBMODULES_URL = '/api/submodules';

/** One sub-module of the library. */
export const submoduleUrl = (submoduleId: string) =>
  `${SUBMODULES_URL}/${encodeURIComponent(submoduleId)}`;

/** The sub-modules linked to one module, in the order of that module. */
export const submodulesUrl = (moduleId: string) => `${moduleUrl(moduleId)}/submodules`;

/** The sub-modules of all modules of one course. */
export const courseSubmodulesUrl = (courseId: string) =>
  `/api/courses/${encodeURIComponent(courseId)}/submodules`;

/** The sub-modules of one module of one course; 404 when the module is not part of it. */
export const courseModuleSubmodulesUrl = (courseId: string, moduleId: string) =>
  `${courseSubmodulesUrl(courseId)}?moduleId=${encodeURIComponent(moduleId)}`;

/** One sub-module of one course; 404 when it is not part of that course. */
export const courseSubmoduleUrl = (courseId: string, submoduleId: string) =>
  `${courseSubmodulesUrl(courseId)}/${encodeURIComponent(submoduleId)}`;

/** API client for the sub-modules of the backend. */
@Injectable({ providedIn: 'root' })
export class SubmoduleService {
  private readonly http = inject(HttpClient);

  /** All sub-modules, sorted by name. Coaches only. */
  getSubmodules(): Observable<Submodule[]> {
    return this.http.get<Submodule[]>(SUBMODULES_URL);
  }

  /** One sub-module. Coaches only (`SubmoduleController`). */
  getSubmodule(submoduleId: string): Observable<Submodule> {
    return this.http.get<Submodule>(submoduleUrl(submoduleId));
  }

  /** The sub-modules of one module. Coaches only. */
  getSubmodulesForModule(moduleId: string): Observable<Submodule[]> {
    return this.http.get<Submodule[]>(submodulesUrl(moduleId));
  }

  /**
   * The sub-modules of one course (`CourseSubmoduleController`). Coaches, and students who
   * may see that course.
   */
  getSubmodulesForCourse(courseId: string): Observable<Submodule[]> {
    return this.http.get<Submodule[]>(courseSubmodulesUrl(courseId));
  }

  /**
   * The sub-modules of one module of a course, in the order of the module
   * (`CourseSubmoduleController`, `?moduleId=`). Coaches, and students who may see that course.
   */
  getSubmodulesForCourseModule(courseId: string, moduleId: string): Observable<Submodule[]> {
    return this.http.get<Submodule[]>(courseModuleSubmodulesUrl(courseId, moduleId));
  }

  /**
   * One sub-module of a course (`CourseSubmoduleController`). Coaches, and students who may see
   * that course. The backend answers 404 when the sub-module is not part of the course.
   */
  getSubmoduleForCourse(courseId: string, submoduleId: string): Observable<Submodule> {
    return this.http.get<Submodule>(courseSubmoduleUrl(courseId, submoduleId));
  }

  /** Links an existing sub-module to a module, at the end. Idempotent. Coaches only. */
  linkToModule(moduleId: string, submoduleId: string): Observable<void> {
    return this.http.put<void>(
      `${submodulesUrl(moduleId)}/${encodeURIComponent(submoduleId)}`,
      null,
    );
  }

  /** Creates a sub-module; with a `moduleId` it is linked to that module right away. Coaches only. */
  createSubmodule(request: CreateSubmoduleRequest): Observable<Submodule> {
    return this.http.post<Submodule>(SUBMODULES_URL, request);
  }
}
