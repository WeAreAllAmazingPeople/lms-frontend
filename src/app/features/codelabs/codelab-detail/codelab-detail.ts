import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { CodelabService } from '../codelab.service';
import { Codelab } from '../codelab.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';
import { CodelabDiscussion } from '../../discussions/codelab-discussion/codelab-discussion';
import { AuthService } from '../../../core/auth/auth.service';
import { CodelabStatus } from '../../progress/codelab-status/codelab-status';
import { ProgressStatus } from '../../progress/progress.model';

/** Where the "back" link of the page goes. */
interface BackLink {
  link: string[];
  label: string;
}

/**
 * CDD-1: the detail of one codelab. Reached in three ways:
 *  - coach, from the dashboard / codelab list:   /codelabs/:codelabId
 *  - coach, from a sub-module page:              /sub-modules/:submoduleId/codelabs/:codelabId
 *      -> GET /api/codelabs/{id}                            (CodelabController, coaches only)
 *  - student (or coach), through a course:
 *      /courses/:courseId/modules/:moduleId/sub-modules/:submoduleId/codelabs/:codelabId
 *      /courses/:courseId/codelabs/:codelabId     (from the codelab overview of the course)
 *      -> GET /api/courses/{courseId}/codelabs/{id}         (CourseCodelabController)
 *
 * CDD-2: below the codelab, its discussion (<app-codelab-discussion>). Through a course it shows the
 * classes of that course; on the coach routes the classes of every course that contains the codelab.
 *
 * PRO-1: through a course, a student sets their status on the codelab (<app-codelab-status>).
 * When it is done, the page gets a green border.
 */
@Component({
  selector: 'app-codelab-detail',
  // Een component dat je in de HTML gebruikt, moet hier in `imports` staan (zoals een Java import).
  imports: [RouterLink, ErrorMessage, CodelabDiscussion, CodelabStatus],
  templateUrl: './codelab-detail.html',
  styleUrl: './codelab-detail.scss',
})
export class CodelabDetail implements OnInit {
  private readonly codelabService = inject(CodelabService);
  /** COD-2: only coaches get the "Edit codelab" button. */
  protected readonly auth = inject(AuthService);

  /** Filled from the route parameter `:codelabId`. */
  readonly codelabId = input.required<string>();
  /** Filled from `:moduleId` on the course route; only used to go back. */
  readonly moduleId = input<string>();
  /** Filled from `:submoduleId` when the page was opened from a sub-module; only used to go back. */
  readonly submoduleId = input<string>();
  /** Filled from `:courseId` on the course route; the backend then checks the codelab is part of it. */
  readonly courseId = input<string>();

  protected readonly state = signal<LoadState<Codelab>>(LOADING);
  /** The student's status on this codelab, kept in sync by <app-codelab-status>. */
  protected readonly myStatus = signal<ProgressStatus | null>(null);

  protected readonly back = computed<BackLink>(() => {
    const courseId = this.courseId();
    const moduleId = this.moduleId();
    const submoduleId = this.submoduleId();
    if (submoduleId) {
      // Through a course the sub-module page sits under its course and module.
      const prefix = courseId && moduleId ? ['/courses', courseId, 'modules', moduleId] : ['/'];
      return { link: [...prefix, 'sub-modules', submoduleId], label: 'Back to sub-module' };
    }
    if (courseId) {
      // Opened from the codelab overview of the course (/courses/:courseId/codelabs/:codelabId).
      return { link: ['/courses', courseId, 'codelabs'], label: 'All codelabs of the course' };
    }
    return { link: ['/codelabs'], label: 'All codelabs' };
  });

  ngOnInit(): void {
    // Route inputs are only set after the constructor, so the call is started here.
    toLoadState(this.load()).subscribe((state) => this.state.set(state));
  }

  private load(): Observable<Codelab> {
    const courseId = this.courseId();
    return courseId
      ? this.codelabService.getCodelabForCourse(courseId, this.codelabId())
      : this.codelabService.getCodelab(this.codelabId());
  }
}
