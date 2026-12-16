import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ModuleService } from '../module.service';
import { Module } from '../module.model';
import { CourseService } from '../../courses/course.service';
import { Course } from '../../courses/course.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { ProgressBar } from '../../../shared/components/progress-bar/progress-bar';
import { AddExisting } from '../../../shared/components/add-existing/add-existing';
import { ProgressService } from '../../progress/progress.service';
import { CourseProgress, moduleProgressOf } from '../../progress/progress.model';

/**
 * COU-3: overview of all modules of one course. Students and coaches open a module within the
 * course from here: course -> module -> sub-module -> codelab.
 *
 * PRO-3: a student sees under every module how much of it they have done.
 */
@Component({
  selector: 'app-course-modules',
  imports: [RouterLink, ErrorMessage, ProgressBar, AddExisting],
  templateUrl: './course-modules.html',
  styleUrl: './course-modules.scss',
})
export class CourseModules implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly moduleService = inject(ModuleService);
  private readonly progressService = inject(ProgressService);

  /** Filled from the route parameter `:courseId` (see `withComponentInputBinding` in app.config.ts). */
  readonly courseId = input.required<string>();

  protected readonly course = signal<Course | null>(null);
  protected readonly modules = signal<Module[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  /** The student's progress on the course; null for coaches and while loading. */
  protected readonly progress = signal<CourseProgress | null>(null);
  protected readonly progressError = signal<HttpErrorResponse | null>(null);

  /** How much of a module of this course the student has done. */
  protected readonly progressOf = computed(() => {
    const progress = this.progress();
    return (moduleId: string) => (progress ? moduleProgressOf(progress, moduleId) : null);
  });

  /** For "Add existing module": the module library, and linking one to this course. */
  protected readonly moduleLibrary = () => this.moduleService.getModules();
  protected readonly linkModule = (moduleId: string) =>
    this.moduleService.linkToCourse(this.courseId(), moduleId);
  protected readonly moduleIds = computed(() => this.modules().map((m) => m.id));

  /** Loads the modules again after one was added. */
  protected reloadModules(): void {
    this.moduleService.getModulesForCourse(this.courseId()).subscribe({
      next: (modules) => this.modules.set(modules),
      error: (error: HttpErrorResponse) => this.error.set(error),
    });
  }

  ngOnInit(): void {
    // All requests run at the same time; the page shows once all have answered.
    forkJoin({
      course: this.courseService.getCourse(this.courseId()),
      modules: this.moduleService.getModulesForCourse(this.courseId()),
    }).subscribe({
      next: ({ course, modules }) => {
        this.course.set(course);
        this.modules.set(modules);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
    this.loadProgress();
  }

  /** Only students have progress. */
  private loadProgress(): void {
    if (!this.auth.isStudent()) return;

    this.progressService.getMyCourseProgress(this.courseId()).subscribe({
      next: (progress) => this.progress.set(progress),
      error: (error: HttpErrorResponse) => this.progressError.set(error),
    });
  }
}
