import { Component, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ModuleService } from '../module.service';
import { Module } from '../module.model';
import { CourseService } from '../../courses/course.service';
import { Course } from '../../courses/course.model';
import { SubmoduleService } from '../../submodules/submodule.service';
import { Submodule } from '../../submodules/submodule.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';

/** COU-3: overview of all modules of one course. */
@Component({
  selector: 'app-course-modules',
  imports: [RouterLink, ErrorMessage],
  templateUrl: './course-modules.html',
  styleUrl: './course-modules.scss',
})
export class CourseModules implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly moduleService = inject(ModuleService);
  private readonly submoduleService = inject(SubmoduleService);

  /** Filled from the route parameter `:courseId` (see `withComponentInputBinding` in app.config.ts). */
  readonly courseId = input.required<string>();

  protected readonly course = signal<Course | null>(null);
  protected readonly modules = signal<Module[]>([]);
  /** SUB-3: the sub-modules of this course; each opens via the course route, so students can too. */
  protected readonly submodules = signal<Submodule[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  ngOnInit(): void {
    // All requests run at the same time; the page shows once all have answered.
    forkJoin({
      course: this.courseService.getCourse(this.courseId()),
      modules: this.moduleService.getModulesForCourse(this.courseId()),
      submodules: this.submoduleService.getSubmodulesForCourse(this.courseId()),
    }).subscribe({
      next: ({ course, modules, submodules }) => {
        this.course.set(course);
        this.modules.set(modules);
        this.submodules.set(submodules);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
