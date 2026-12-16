import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';
import { ModuleService } from '../module.service';
import { Module } from '../module.model';
import { SubmoduleService } from '../../submodules/submodule.service';
import { Submodule } from '../../submodules/submodule.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { ProgressBar } from '../../../shared/components/progress-bar/progress-bar';
import { AddExisting } from '../../../shared/components/add-existing/add-existing';
import { AuthService } from '../../../core/auth/auth.service';
import { ProgressService } from '../../progress/progress.service';
import { CourseProgress, submoduleProgressOf } from '../../progress/progress.model';

/**
 * One module with its sub-modules. Reached in two ways:
 *  - coach, from the module library / dashboard:   /modules/:moduleId
 *      -> GET /api/modules/{id}                           (ModuleController, coaches only)
 *      -> GET /api/modules/{id}/submodules                (ModuleSubmoduleController, coaches only)
 *  - student (or coach), from a course page:       /courses/:courseId/modules/:moduleId
 *      -> GET /api/courses/{courseId}/modules/{id}               (CourseModuleController)
 *      -> GET /api/courses/{courseId}/submodules?moduleId={id}   (CourseSubmoduleController)
 *    From there the sub-modules and codelabs open within the course too, so the discussion of a
 *    codelab knows the course and with it the class(es) of the user (CDD-2).
 *
 * PRO-2: on the course route a student sees under every sub-module how much of it they have done.
 */
@Component({
  selector: 'app-module-overview',
  imports: [ErrorMessage, RouterLink, ProgressBar, AddExisting],
  templateUrl: './module-overview.html',
  styleUrl: '../course-modules/course-modules.scss',
})
export class ModuleOverview implements OnInit {
  private readonly moduleService = inject(ModuleService);
  private readonly submoduleService = inject(SubmoduleService);
  private readonly progressService = inject(ProgressService);
  protected readonly auth = inject(AuthService);

  /** Filled from the route parameter `:moduleId`. */
  readonly moduleId = input.required<string>();
  /** Filled from `:courseId`, only on the course route; empty when a coach comes from the library. */
  readonly courseId = input<string>();

  protected readonly module = signal<Module | null>(null);
  protected readonly submodules = signal<Submodule[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  /** The student's progress on the course; null for coaches, outside a course, and while loading. */
  protected readonly progress = signal<CourseProgress | null>(null);
  protected readonly progressError = signal<HttpErrorResponse | null>(null);

  /** How much of a sub-module of this module the student has done. */
  protected readonly progressOf = computed(() => {
    const progress = this.progress();
    return (submoduleId: string) =>
      progress ? submoduleProgressOf(progress, this.moduleId(), submoduleId) : null;
  });

  /** A sub-module opens under the same route: within the course, or in the coach's library. */
  protected readonly submoduleLink = computed(() => {
    const courseId = this.courseId();
    const prefix = courseId ? ['/courses', courseId, 'modules', this.moduleId()] : ['/'];
    return (submoduleId: string) => [...prefix, 'sub-modules', submoduleId];
  });

  /** For "Add existing submodule": the submodule library, and linking one to this module. */
  protected readonly submoduleLibrary = () => this.submoduleService.getSubmodules();
  protected readonly linkSubmodule = (submoduleId: string) =>
    this.submoduleService.linkToModule(this.moduleId(), submoduleId);
  protected readonly submoduleIds = computed(() => this.submodules().map((s) => s.id));

  /** Loads the sub-modules again after one was added. */
  protected reloadSubmodules(): void {
    this.loadSubmodules().subscribe({
      next: (submodules) => this.submodules.set(submodules),
      error: (error: HttpErrorResponse) => this.error.set(error),
    });
  }

  private loadSubmodules(): Observable<Submodule[]> {
    const courseId = this.courseId();
    return courseId
      ? this.submoduleService.getSubmodulesForCourseModule(courseId, this.moduleId())
      : this.submoduleService.getSubmodulesForModule(this.moduleId());
  }

  ngOnInit(): void {
    // Route inputs are only set after the constructor, so the choice is made here.
    const courseId = this.courseId();
    forkJoin({
      module: courseId
        ? this.moduleService.getModuleForCourse(courseId, this.moduleId())
        : this.moduleService.getModule(this.moduleId()),
      submodules: this.loadSubmodules(),
    }).subscribe({
      next: ({ module, submodules }) => {
        this.module.set(module);
        this.submodules.set(submodules);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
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
}
