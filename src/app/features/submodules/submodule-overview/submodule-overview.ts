import { Component, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { SubmoduleService } from '../submodule.service';
import { Submodule } from '../submodule.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';

/**
 * One sub-module. Reached in two ways:
 *  - coach, from the dashboard / sub-module list / module page:  /sub-modules/:submoduleId
 *      -> GET /api/submodules/{id}                 (SubmoduleController, coaches only)
 *  - student (or coach), from a course page:      /courses/:courseId/sub-modules/:submoduleId
 *      -> GET /api/courses/{courseId}/submodules/{id}   (CourseSubmoduleController)
 */
@Component({
  selector: 'app-submodule-overview',
  imports: [RouterLink, ErrorMessage],
  templateUrl: './submodule-overview.html',
  styleUrl: './submodule-overview.scss',
})
export class SubmoduleOverview implements OnInit {
  private readonly submoduleService = inject(SubmoduleService);

  /** Filled from the route parameter `:submoduleId`. */
  readonly submoduleId = input.required<string>();
  /** Filled from `:courseId`, only on the course route; empty when a coach comes from the dashboard. */
  readonly courseId = input<string>();

  protected readonly submodule = signal<Submodule | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  ngOnInit(): void {
    // Route inputs are only set after the constructor, so the choice is made here.
    this.load().subscribe({
      next: (submodule) => {
        this.submodule.set(submodule);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  /** On the course route the backend also checks that the sub-module is part of that course. */
  private load(): Observable<Submodule> {
    const courseId = this.courseId();
    return courseId
      ? this.submoduleService.getSubmoduleForCourse(courseId, this.submoduleId())
      : this.submoduleService.getSubmodule(this.submoduleId());
  }
}
