import { Component, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ModuleService } from '../module.service';
import { Module } from '../module.model';
import { CourseService } from '../../courses/course.service';
import { Course } from '../../courses/course.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';

/**
 * COU-3: overview of all modules of one course. Students and coaches open a module within the
 * course from here: course -> module -> sub-module -> codelab.
 */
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

  /** Filled from the route parameter `:courseId` (see `withComponentInputBinding` in app.config.ts). */
  readonly courseId = input.required<string>();

  protected readonly course = signal<Course | null>(null);
  protected readonly modules = signal<Module[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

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
  }
}
