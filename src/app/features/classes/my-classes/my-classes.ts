import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ClassesService } from '../classes.service';
import { ClassGroup } from '../classes.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { LOADING, LoadState, loadSignal, toLoadState } from '../../../shared/data/load-state';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProgressBar } from '../../../shared/components/progress-bar/progress-bar';
import { ProgressService } from '../../progress/progress.service';
import { ProgressCount } from '../../progress/progress.model';
import { catchError, forkJoin, map, of } from 'rxjs';

/**
 * The "My Classes" page (/my-classes). Coaches see the classes they teach; students see the
 * classes they are in (CLA-2), with a dropdown to join another class.
 * PRO-4: under every class with a course, a bar shows how much of that course the student has done.
 */
@Component({
  selector: 'app-my-classes',
  imports: [ErrorMessage, RouterLink, ProgressBar],
  templateUrl: './my-classes.html',
  styleUrl: './my-classes.scss',
})
export class MyClasses {
  private readonly classesService = inject(ClassesService);
  private readonly auth = inject(AuthService);
  private readonly progressService = inject(ProgressService);

  protected readonly myClasses = signal<LoadState<ClassGroup[]>>(LOADING);
  protected readonly selectedId = signal('');
  protected readonly joining = signal(false);
  protected readonly joinError = signal<HttpErrorResponse | null>(null);
  protected readonly isCoach = this.auth.isCoach();
  protected readonly allClasses = loadSignal(
    this.isCoach ? of([]) : this.classesService.getAllClasses(),
  );

  /** The student's progress per course id. A course whose progress failed to load is left out. */
  protected readonly progressByCourse = signal<ReadonlyMap<string, ProgressCount>>(new Map());

  /** Only the classes the student is not in yet can be joined. */
  protected readonly joinableClasses = computed(() => {
    const mine = new Set((this.myClasses().data ?? []).map((c) => c.id));
    return (this.allClasses().data ?? []).filter((c) => !mine.has(c.id));
  });

  constructor() {
    this.loadMyClasses();
  }

  protected join(): void {
    const classGroupId = this.selectedId();
    if (!classGroupId || this.joining()) return;

    this.joining.set(true);
    this.joinError.set(null);
    this.classesService.joinClass(classGroupId).subscribe({
      next: () => {
        this.joining.set(false);
        this.selectedId.set('');
        this.loadMyClasses();
      },
      error: (error: HttpErrorResponse) => {
        this.joining.set(false);
        this.joinError.set(error);
      },
    });
  }

  private loadMyClasses(): void {
    this.classesService
      .getMyClasses()
      .pipe(toLoadState)
      .subscribe((state) => {
        this.myClasses.set(state);
        // Only students have progress (PRO-1).
        if (state.data && !this.isCoach) this.loadProgress(state.data);
      });
  }

  /**
   * One request per course, not per class: two classes can follow the same course. The requests run
   * at the same time; one that fails only leaves out the bar of its course, not the other bars.
   */
  private loadProgress(classes: ClassGroup[]): void {
    const courseIds = [...new Set(classes.map((c) => c.courseId).filter((id) => id !== null))];
    if (courseIds.length === 0) return;

    forkJoin(
      courseIds.map((courseId) =>
        this.progressService.getMyCourseProgress(courseId).pipe(
          map(({ done, total }) => [courseId, { done, total }] as const),
          catchError(() => of(null)),
        ),
      ),
    ).subscribe((entries) =>
      this.progressByCourse.set(new Map(entries.filter((entry) => entry !== null))),
    );
  }
}
