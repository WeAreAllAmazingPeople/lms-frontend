import { Component, inject, input, model, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { ProgressService } from '../progress.service';
import { PROGRESS_STATUSES, ProgressStatus, statusOf } from '../progress.model';

/**
 * PRO-1: the logged-in student's status on one codelab of a course, as a dropdown.
 * A change is saved right away; when saving fails, the dropdown goes back to the saved status.
 *
 * `status` is a two-way binding (`[(status)]`), so the page around it can react to it
 * (e.g. a green border when the codelab is done). It is null while loading.
 */
@Component({
  selector: 'app-codelab-status',
  imports: [ErrorMessage],
  templateUrl: './codelab-status.html',
  styleUrl: './codelab-status.scss',
})
export class CodelabStatus implements OnInit {
  private readonly progressService = inject(ProgressService);

  readonly courseId = input.required<string>();
  readonly codelabId = input.required<string>();
  readonly status = model<ProgressStatus | null>(null);

  protected readonly statuses = PROGRESS_STATUSES;
  protected readonly loadError = signal<HttpErrorResponse | null>(null);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly saveError = signal<HttpErrorResponse | null>(null);

  ngOnInit(): void {
    // Route inputs are only set after the constructor, so the call is started here.
    this.progressService.getMyCourseProgress(this.courseId()).subscribe({
      next: (progress) => this.status.set(statusOf(progress, this.codelabId())),
      error: (error: HttpErrorResponse) => this.loadError.set(error),
    });
  }

  protected change(status: ProgressStatus): void {
    const previous = this.status();
    this.status.set(status); // show the choice right away, before the backend answers
    this.saving.set(true);
    this.saved.set(false);
    this.saveError.set(null);

    this.progressService.updateStatus(this.courseId(), this.codelabId(), status).subscribe({
      next: (progress) => {
        this.status.set(progress.status);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: (error: HttpErrorResponse) => {
        this.status.set(previous);
        this.saving.set(false);
        this.saveError.set(error);
      },
    });
  }
}
