import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateModuleRequest, Module, UpdateModuleRequest } from './module.model';

/** The module library: all modules, linked to a course or not. */
export const MODULES_URL = '/api/modules';

/** One module of the library. */
export const moduleUrl = (moduleId: string) => `${MODULES_URL}/${encodeURIComponent(moduleId)}`;

/** The modules linked to one course, in the order of that course. */
export const modulesUrl = (courseId: string) =>
  `/api/courses/${encodeURIComponent(courseId)}/modules`;

/** One module of one course (GET), or the link between them (PUT / DELETE). */
export const courseModuleUrl = (courseId: string, moduleId: string) =>
  `${modulesUrl(courseId)}/${encodeURIComponent(moduleId)}`;

/** API client for the modules of the backend. */
@Injectable({ providedIn: 'root' })
export class ModuleService {
  private readonly http = inject(HttpClient);

  /** All modules, sorted by name. Coaches only. */
  getModules(): Observable<Module[]> {
    return this.http.get<Module[]>(MODULES_URL);
  }

  /** One module. Coaches only. */
  getModule(moduleId: string): Observable<Module> {
    return this.http.get<Module>(moduleUrl(moduleId));
  }

  /** The modules of a course, in the order of the course. Coaches, and students who may see it. */
  getModulesForCourse(courseId: string): Observable<Module[]> {
    return this.http.get<Module[]>(modulesUrl(courseId));
  }

  /**
   * One module of a course (`CourseModuleController`). Coaches, and students who may see that
   * course. The backend answers 404 when the module is not part of the course.
   */
  getModuleForCourse(courseId: string, moduleId: string): Observable<Module> {
    return this.http.get<Module>(courseModuleUrl(courseId, moduleId));
  }

  /** Creates a module; with a `courseId` it is linked to that course right away. Coaches only. */
  createModule(request: CreateModuleRequest): Observable<Module> {
    return this.http.post<Module>(MODULES_URL, request);
  }

  /** Renames a module; the new name shows in every course it is linked to. Coaches only. */
  updateModule(moduleId: string, request: UpdateModuleRequest): Observable<Module> {
    return this.http.put<Module>(moduleUrl(moduleId), request);
  }

  /** Links an existing module to a course. Idempotent. Coaches only. */
  linkToCourse(courseId: string, moduleId: string): Observable<void> {
    return this.http.put<void>(courseModuleUrl(courseId, moduleId), null);
  }

  /** Removes the module from the course; the module itself is never deleted. Coaches only. */
  unlinkFromCourse(courseId: string, moduleId: string): Observable<void> {
    return this.http.delete<void>(courseModuleUrl(courseId, moduleId));
  }
}
