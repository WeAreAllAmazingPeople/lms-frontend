import { Component, computed, input } from '@angular/core';

/**
 * A bar that shows how many of a set of codelabs are done, with "x% completed" under it.
 * Used for a submodule, a module, a course and a class (PRO-2 to PRO-4).
 *
 * The percentage is rounded down, so 100% only shows when everything is done.
 * With `total` 0 there is nothing to complete: the bar stays empty and says so.
 */
@Component({
  selector: 'app-progress-bar',
  templateUrl: './progress-bar.html',
  styleUrl: './progress-bar.scss',
})
export class ProgressBar {
  readonly done = input.required<number>();
  readonly total = input.required<number>();
  /** What the bar is about, for screen readers, e.g. 'Progress of Java Fundamentals'. */
  readonly label = input.required<string>();

  protected readonly percent = computed(() =>
    this.total() === 0 ? 0 : Math.floor((this.done() / this.total()) * 100),
  );
  protected readonly complete = computed(() => this.total() > 0 && this.done() === this.total());
  protected readonly text = computed(() =>
    this.total() === 0 ? 'No codelabs yet' : `${this.percent()}% completed`,
  );
}
