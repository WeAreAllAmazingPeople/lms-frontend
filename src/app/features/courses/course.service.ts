import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Course, CreateCourseRequest, UpdateCourseRequest } from './course.model';
import { ClassGroup } from '../classes/classes.model';

export const COURSES_URL = '/api/courses';

/** De klassen die één cursus volgen: GET /api/courses/{courseId}/class-groups. */
export const courseClassGroupsUrl = (courseId: string) =>
  `${COURSES_URL}/${encodeURIComponent(courseId)}/class-groups`;

/** API client for the courses of the backend. */
@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);

  getCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(COURSES_URL);
  }

  getCourse(id: string): Observable<Course> {
    return this.http.get<Course>(`${COURSES_URL}/${encodeURIComponent(id)}`);
  }

  createCourse(request: CreateCourseRequest): Observable<Course> {
    return this.http.post<Course>(COURSES_URL, request);
  }

  updateCourse(id: string, request: UpdateCourseRequest): Observable<Course> {
    return this.http.put<Course>(`${COURSES_URL}/${encodeURIComponent(id)}`, request);
  }

  /**
   * TODO CDD-2: de klassen die deze cursus volgen (backend: CourseClassGroupController).
   *   -> GET naar courseClassGroupsUrl(courseId)
   * De backend filtert zelf: een coach krijgt alle klassen, een student enkel zijn eigen klas(sen).
   * De discussie gebruikt dit om te weten in welke klas je post.
   * Hint: zelfde patroon als `getCourses()` hierboven, maar met `ClassGroup[]` als type.
   */
  getClassesForCourse(courseId: string): Observable<ClassGroup[]> {
    throw new Error('TODO CDD-2: getClassesForCourse');
  }
}
