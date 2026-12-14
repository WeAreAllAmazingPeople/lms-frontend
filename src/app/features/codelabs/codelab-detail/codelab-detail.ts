import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { CodelabService } from '../codelab.service';
import { Codelab } from '../codelab.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';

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
 *  - student (or coach), through a course:       /courses/:courseId/sub-modules/:submoduleId/codelabs/:codelabId
 *      -> GET /api/courses/{courseId}/codelabs/{id}         (CourseCodelabController)
 *
 * The discussion of the codelab (CDD-2) will be shown on this page as well.
 */
@Component({
  selector: 'app-codelab-detail',
  imports: [RouterLink, ErrorMessage],
  templateUrl: './codelab-detail.html',
  styleUrl: './codelab-detail.scss',
})
export class CodelabDetail implements OnInit {
  private readonly codelabService = inject(CodelabService);

  /** Filled from the route parameter `:codelabId`. */
  readonly codelabId = input.required<string>();
  /** Filled from `:submoduleId` when the page was opened from a sub-module; only used to go back. */
  readonly submoduleId = input<string>();
  /** Filled from `:courseId` on the course route; the backend then checks the codelab is part of it. */
  readonly courseId = input<string>();

  protected readonly state = signal<LoadState<Codelab>>(LOADING);

  protected readonly back = computed<BackLink>(() => {
    const courseId = this.courseId();
    const submoduleId = this.submoduleId();
    if (submoduleId) {
      const prefix = courseId ? ['/courses', courseId] : ['/'];
      return { link: [...prefix, 'sub-modules', submoduleId], label: 'Back to sub-module' };
    }
    if (courseId) {
      return { link: ['/courses', courseId], label: 'Back to course' };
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
