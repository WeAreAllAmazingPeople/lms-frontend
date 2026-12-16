import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Codelab, CreateCodelabRequest, UpdateCodelabRequest } from './codelab.model';
import { submoduleUrl } from '../submodules/submodule.service';
import { ClassGroup } from '../classes/classes.model';

/** The codelab library: all codelabs, linked to a sub-module or not. */
export const CODELABS_URL = '/api/codelabs';

/** One codelab of the library. */
export const codelabUrl = (codelabId: string) => `${CODELABS_URL}/${encodeURIComponent(codelabId)}`;

/** The codelabs linked to one sub-module, in the order of that sub-module. */
export const submoduleCodelabsUrl = (submoduleId: string) =>
  `${submoduleUrl(submoduleId)}/codelabs`;

/** All codelabs of one course. */
export const courseCodelabsUrl = (courseId: string) =>
  `/api/courses/${encodeURIComponent(courseId)}/codelabs`;

/** The codelabs of one sub-module of one course; 404 when the sub-module is not part of it. */
export const courseSubmoduleCodelabsUrl = (courseId: string, submoduleId: string) =>
  `${courseCodelabsUrl(courseId)}?submoduleId=${encodeURIComponent(submoduleId)}`;

/** One codelab of one course; 404 when it is not part of that course. */
export const courseCodelabUrl = (courseId: string, codelabId: string) =>
  `${courseCodelabsUrl(courseId)}/${encodeURIComponent(codelabId)}`;

/** The classes that follow one codelab: every class whose course contains it. Coaches only. */
export const codelabClassGroupsUrl = (codelabId: string) => `${codelabUrl(codelabId)}/class-groups`;

/** API client for the codelabs of the backend. */
@Injectable({ providedIn: 'root' })
export class CodelabService {
  private readonly http = inject(HttpClient);

  /** Links an existing codelab to a sub-module, at the end. Idempotent. Coaches only. */
  linkToSubmodule(submoduleId: string, codelabId: string): Observable<void> {
    return this.http.put<void>(
      `${submoduleCodelabsUrl(submoduleId)}/${encodeURIComponent(codelabId)}`,
      null,
    );
  }

  /** All codelabs, sorted by name. Coaches only. */
  getCodelabs(): Observable<Codelab[]> {
    return this.http.get<Codelab[]>(CODELABS_URL);
  }

  /** One codelab. Coaches only (`CodelabController`). */
  getCodelab(codelabId: string): Observable<Codelab> {
    return this.http.get<Codelab>(codelabUrl(codelabId));
  }

  /** The codelabs of one sub-module. Coaches only (`SubmoduleCodelabController`). */
  getCodelabsForSubmodule(submoduleId: string): Observable<Codelab[]> {
    return this.http.get<Codelab[]>(submoduleCodelabsUrl(submoduleId));
  }

  /**
   * The codelabs of one sub-module of a course, in the order of the sub-module
   * (`CourseCodelabController`, `?submoduleId=`). Coaches, and students who may see that course.
   */
  getCodelabsForCourseSubmodule(courseId: string, submoduleId: string): Observable<Codelab[]> {
    return this.http.get<Codelab[]>(courseSubmoduleCodelabsUrl(courseId, submoduleId));
  }

  /** All codelabs of a course (`CourseCodelabController`). Coaches, and students who may see it. */
  getCodelabsForCourse(courseId: string): Observable<Codelab[]> {
    return this.http.get<Codelab[]>(courseCodelabsUrl(courseId));
  }

  /**
   * One codelab of a course (`CourseCodelabController`). Coaches, and students who may see that
   * course. The backend answers 404 when the codelab is not part of the course.
   */
  getCodelabForCourse(courseId: string, codelabId: string): Observable<Codelab> {
    return this.http.get<Codelab>(courseCodelabUrl(courseId, codelabId));
  }

  /**
   * The classes that follow a codelab (`CodelabClassGroupController`), sorted by name. Coaches only:
   * used to pick the class of the discussion when a coach opens a codelab outside a course (CDD-2).
   */
  getClassesForCodelab(codelabId: string): Observable<ClassGroup[]> {
    return this.http.get<ClassGroup[]>(codelabClassGroupsUrl(codelabId));
  }

  /** Creates a codelab; with a `submoduleId` it is linked to that sub-module right away. Coaches only. */
  createCodelab(request: CreateCodelabRequest): Observable<Codelab> {
    return this.http.post<Codelab>(CODELABS_URL, request);
  }

  /** COD-2: saves the new name, description and url of a codelab. Coaches only. */
  updateCodelab(codelabId: string, request: UpdateCodelabRequest): Observable<Codelab> {
    return this.http.put<Codelab>(codelabUrl(codelabId), request);
  }
}
