import {Component, inject, input, OnInit, signal} from '@angular/core';
import {ClassesService} from '../classes.service';
import {LOADING, LoadState, toLoadState} from '../../../shared/data/load-state';
import {ClassGroupOverview} from '../classes.model';
import {ErrorMessage} from '../../../shared/components/error-message/error-message';

@Component({
  imports: [
    ErrorMessage
  ],
  selector: 'app-class-overview',
  styleUrl: './class-overview.scss',
  templateUrl: './class-overview.html',
})
export class ClassOverview implements OnInit {
  private readonly classesService = inject(ClassesService);

  readonly classId = input.required<string>();

  protected readonly state = signal<LoadState<ClassGroupOverview>>(LOADING);

  ngOnInit() {
    this.classesService
      .getClassOverview(this.classId())
      .pipe(toLoadState)
      .subscribe((state) => this.state.set(state));
  }
}
