import { Component, inject, input, signal } from '@angular/core';
import { CourseService } from '../../courses/course.service';
import { CodelabService } from '../codelab.service';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';
import { Course } from '../../courses/course.model';
import { Codelab } from '../codelab.model';
import { forkJoin } from 'rxjs';
import { RouterLink } from '@angular/router';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';

interface CourseCodelabs {
  course: Course;
  codelabs: Codelab[];
}

@Component({
  imports: [RouterLink, ErrorMessage],
  selector: 'app-codelabs-overview',
  styleUrl: './codelab-overview.scss',
  templateUrl: './codelab-overview.html',
})
export class CodelabOverview {
  private readonly courseService = inject(CourseService);
  private readonly codelabService = inject(CodelabService);

  readonly courseId = input.required<string>();

  protected readonly state = signal<LoadState<CourseCodelabs>>(LOADING);

  ngOnInit(): void {
    toLoadState(
      forkJoin({
        course: this.courseService.getCourse(this.courseId()),
        codelabs: this.codelabService.getCodelabsForCourse(this.courseId()),
      }),
    ).subscribe((state) => this.state.set(state));
  }
}
