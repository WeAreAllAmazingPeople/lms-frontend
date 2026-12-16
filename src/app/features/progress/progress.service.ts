import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { courseCodelabUrl } from '../codelabs/codelab.service';
import { CodelabProgress, CourseProgress, ProgressStatus } from './progress.model';

/** The logged-in student's progress on one course. */
export const myCourseProgressUrl = (courseId: string) =>
  `/api/courses/${encodeURIComponent(courseId)}/progress/me`;

/** The logged-in student's status on one codelab of a course. */
export const codelabProgressUrl = (courseId: string, codelabId: string) =>
  `${courseCodelabUrl(courseId, codelabId)}/progress`;

/** API client for the progress of the logged-in student (PRO-1 to PRO-4). Students only. */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly http = inject(HttpClient);

  /** The progress on a course of one of the student's classes: counts per level, status per codelab. */
  getMyCourseProgress(courseId: string): Observable<CourseProgress> {
    return this.http.get<CourseProgress>(myCourseProgressUrl(courseId));
  }

  /** Saves the status of a codelab. The status belongs to the codelab, in every course that uses it. */
  updateStatus(
    courseId: string,
    codelabId: string,
    status: ProgressStatus,
  ): Observable<CodelabProgress> {
    return this.http.put<CodelabProgress>(codelabProgressUrl(courseId, codelabId), { status });
  }
}
