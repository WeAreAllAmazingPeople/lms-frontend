import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ClassGroup, ClassGroupOverview, CreateClassRequest, Enrollment } from './classes.model';

export const CLASSES_URL = '/api/class-groups';
export const MY_CLASSES_URL = '/api/class-groups/mine';

@Injectable({ providedIn: 'root' })
export class ClassesService {
  private readonly http = inject(HttpClient);

  createClass(request: CreateClassRequest): Observable<ClassGroup> {
    return this.http.post<ClassGroup>(CLASSES_URL, request);
  }

  /** All classes, so a student can pick one to join. */
  getAllClasses(): Observable<ClassGroup[]> {
    return this.http.get<ClassGroup[]>(CLASSES_URL);
  }

  /** The classes the logged-in student is enrolled in. */
  getMyClasses(): Observable<ClassGroup[]> {
    return this.http.get<ClassGroup[]>(MY_CLASSES_URL);
  }

  /** Enrolls the logged-in student in a class. */
  joinClass(classGroupId: string): Observable<Enrollment> {
    return this.http.post<Enrollment>(`${CLASSES_URL}/${classGroupId}/enrollments`, null);
  }

  /** One class with its coaches and students (CLA-3). Only members of the class may read it (403 otherwise). */
  getClassOverview(classGroupId: string): Observable<ClassGroupOverview> {
    return this.http.get<ClassGroupOverview>(`${CLASSES_URL}/${classGroupId}`);
  }
}
