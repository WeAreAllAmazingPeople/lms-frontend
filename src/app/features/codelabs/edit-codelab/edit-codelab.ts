import { Component, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { showFieldErrors } from '../../../shared/forms/form-errors';
import { CodelabService } from '../codelab.service';
import {
  codelabDetailsForm,
  CodelabFields,
  toCodelabDetails,
} from '../codelab-fields/codelab-fields';

/** COD-2: a coach changes the name, description and url of a codelab, then goes back to it. */
@Component({
  selector: 'app-edit-codelab',
  imports: [ReactiveFormsModule, RouterLink, ErrorMessage, CodelabFields],
  templateUrl: './edit-codelab.html',
  styleUrl: '../../courses/create-course/create-course.scss',
})
export class EditCodelab implements OnInit {
  private readonly codelabService = inject(CodelabService);
  private readonly router = inject(Router);

  /** Filled from the route parameter `:codelabId`. */
  readonly codelabId = input.required<string>();

  protected readonly form = codelabDetailsForm(inject(NonNullableFormBuilder));
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  /** The codelab could not be loaded (e.g. 404): the page shows only this error, no form. */
  protected readonly loadError = signal<HttpErrorResponse | null>(null);
  /** Saving failed with an error that belongs to no field (e.g. 403, server down). */
  protected readonly error = signal<HttpErrorResponse | null>(null);

  ngOnInit(): void {
    // Pre-fill the form with what is saved now, so the coach only changes what is different.
    this.codelabService.getCodelab(this.codelabId()).subscribe({
      next: ({ name, description, url }) => {
        this.form.setValue({ name, description, url: url ?? '' });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loadError.set(error);
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.codelabService.updateCodelab(this.codelabId(), toCodelabDetails(this.form)).subscribe({
      next: () => this.router.navigate(['/codelabs', this.codelabId()]),
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (!showFieldErrors(error, this.form.controls)) {
          this.error.set(error);
        }
      },
    });
  }
}
