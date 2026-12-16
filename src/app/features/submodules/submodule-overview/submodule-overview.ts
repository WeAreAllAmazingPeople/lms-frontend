import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { SubmoduleService } from '../submodule.service';
import { Submodule } from '../submodule.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { AddExisting } from '../../../shared/components/add-existing/add-existing';
import { CodelabService } from '../../codelabs/codelab.service';
import { Codelab } from '../../codelabs/codelab.model';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';
import { AuthService } from '../../../core/auth/auth.service';
import { ProgressService } from '../../progress/progress.service';
import { CourseProgress, statusLabel, statusOf } from '../../progress/progress.model';

/**
 * One sub-module with its codelabs. Reached in two ways:
 *  - coach, from the dashboard / sub-module list / module page:  /sub-modules/:submoduleId
 *      -> GET /api/submodules/{id}                 (SubmoduleController, coaches only)
 *      -> GET /api/submodules/{id}/codelabs        (SubmoduleCodelabController, coaches only)
 *  - student (or coach), from a module of a course:
 *      /courses/:courseId/modules/:moduleId/sub-modules/:submoduleId
 *      -> GET /api/courses/{courseId}/submodules/{id}                   (CourseSubmoduleController)
 *      -> GET /api/courses/{courseId}/codelabs?submoduleId={id}         (CourseCodelabController)
 *
 * PRO-1: on the course route a student also sees their status under every codelab; done ones are green.
 *      -> GET /api/courses/{courseId}/progress/me                       (CourseProgressController)
 */
@Component({
  selector: 'app-submodule-overview',
  imports: [RouterLink, ErrorMessage, AddExisting],
  templateUrl: './submodule-overview.html',
  styleUrl: './submodule-overview.scss',
})
export class SubmoduleOverview implements OnInit {
  private readonly submoduleService = inject(SubmoduleService);
  private readonly codelabService = inject(CodelabService);
  private readonly progressService = inject(ProgressService);
  protected readonly auth = inject(AuthService);

  /** Filled from the route parameter `:submoduleId`. */
  readonly submoduleId = input.required<string>();
  /** Filled from `:courseId`, only on the course route; empty when a coach comes from the dashboard. */
  readonly courseId = input<string>();
  /** Filled from `:moduleId`, only on the course route; used for the links back and to the codelabs. */
  readonly moduleId = input<string>();

  /** On the course route, the page of the module (within the course) this sub-module was opened from. */
  protected readonly courseModuleLink = computed(() => {
    const courseId = this.courseId();
    const moduleId = this.moduleId();
    return courseId && moduleId ? ['/courses', courseId, 'modules', moduleId] : null;
  });

  protected readonly submodule = signal<Submodule | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  protected readonly codelabs = signal<LoadState<Codelab[]>>(LOADING);

  /** The student's progress on the course; null for coaches, outside a course, and while loading. */
  protected readonly progress = signal<CourseProgress | null>(null);
  protected readonly progressError = signal<HttpErrorResponse | null>(null);

  /** The status of a codelab as the student sees it, or null when there is no progress to show. */
  protected readonly statusOfCodelab = computed(() => {
    const progress = this.progress();
    return (codelabId: string) => {
      if (!progress) return null;
      const status = statusOf(progress, codelabId);
      return { done: status === 'DONE', label: statusLabel(status) };
    };
  });

  /** The detail page of a codelab stays under the same route, so it can link back here. */
  protected readonly codelabLink = computed(() => {
    const base = ['sub-modules', this.submoduleId(), 'codelabs'];
    const prefix = this.courseModuleLink() ?? ['/'];
    return (codelabId: string) => [...prefix, ...base, codelabId];
  });

  /** For "Add existing codelab": the codelab library, and linking one to this sub-module. */
  protected readonly codelabLibrary = () => this.codelabService.getCodelabs();
  protected readonly linkCodelab = (codelabId: string) =>
    this.codelabService.linkToSubmodule(this.submoduleId(), codelabId);
  protected readonly codelabIds = computed(() => (this.codelabs().data ?? []).map((c) => c.id));

  /** Loads the codelabs again after one was added. */
  protected reloadCodelabs(): void {
    toLoadState(this.loadCodelabs()).subscribe((state) => this.codelabs.set(state));
  }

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
    this.reloadCodelabs();
    this.loadProgress();
  }

  /** Only students have progress, and only through a course. */
  private loadProgress(): void {
    const courseId = this.courseId();
    if (!courseId || !this.auth.isStudent()) return;

    this.progressService.getMyCourseProgress(courseId).subscribe({
      next: (progress) => this.progress.set(progress),
      error: (error: HttpErrorResponse) => this.progressError.set(error),
    });
  }

  /** On the course route the backend also checks that the sub-module is part of that course. */
  private load(): Observable<Submodule> {
    const courseId = this.courseId();
    return courseId
      ? this.submoduleService.getSubmoduleForCourse(courseId, this.submoduleId())
      : this.submoduleService.getSubmodule(this.submoduleId());
  }

  private loadCodelabs(): Observable<Codelab[]> {
    const courseId = this.courseId();
    return courseId
      ? this.codelabService.getCodelabsForCourseSubmodule(courseId, this.submoduleId())
      : this.codelabService.getCodelabsForSubmodule(this.submoduleId());
  }
}
