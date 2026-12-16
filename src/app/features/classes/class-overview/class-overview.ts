import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { ClassesService } from '../classes.service';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';
import { ClassGroupOverview } from '../classes.model';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';

@Component({
  imports: [ErrorMessage, RouterLink],
  selector: 'app-class-overview',
  styleUrl: './class-overview.scss',
  templateUrl: './class-overview.html',
})
export class ClassOverview {
  private readonly classesService = inject(ClassesService);

  readonly classId = input.required<string>();

  protected readonly state = signal<LoadState<ClassGroupOverview>>(LOADING);

  constructor() {
    // Reload whenever the route's :classId changes; the component is reused between classes.
    toObservable(this.classId)
      .pipe(
        switchMap((classId) => this.classesService.getClassOverview(classId).pipe(toLoadState)),
        takeUntilDestroyed(),
      )
      .subscribe((state) => this.state.set(state));
  }
}
