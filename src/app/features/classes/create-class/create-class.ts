import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ClassesService } from '../classes.service';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { ClassNameInput } from '../class-name-input/class-name-input';
import { CourseService } from '../../courses/course.service';
import { loadSignal } from '../../../shared/data/load-state';

/**
 * Same rule as the backend (`CreateClassGroupRequest`): <TOPIC>_YYYY_MM,
 * e.g. JAVA_2026_11. Uppercase topic, 4-digit year, month 01 to 12.
 */
export const CLASS_NAME_PATTERN = /^[A-Z]+_[0-9]{4}_(0[1-9]|1[0-2])$/;

/** Field error as returned by the backend on a 400: `[{ "field": "name", "message": "..." }]`. */
interface FieldError {
  field: string;
  message: string;
}

@Component({
  selector: 'app-create-class',
  imports: [ReactiveFormsModule, RouterLink, ErrorMessage, ClassNameInput],
  templateUrl: './create-class.html',
  styleUrl: './create-class.scss',
})
export class CreateClass {
  private readonly classesService = inject(ClassesService);
  private readonly router = inject(Router);

  protected readonly courses = loadSignal(inject(CourseService).getCourses());
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(CLASS_NAME_PATTERN)]],
    courseId: [''],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, courseId } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.classesService.createClass({ name, courseId: courseId || null }).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (!this.showNameError(error)) {
          this.error.set(error);
        }
      },
    });
  }

  /**
   * Shows the backend's message under the name field when it is about the name:
   * a 400 with a field error on `name`, or a 409 (a class with that name already exists).
   * Returns false when the error is about something else.
   */
  private showNameError(error: HttpErrorResponse): boolean {
    let message: string | undefined;
    if (error.status === 400 && Array.isArray(error.error)) {
      message = (error.error as FieldError[]).find((e) => e.field === 'name')?.message;
    } else if (error.status === 409) {
      message = error.error?.message;
    }
    if (!message) {
      return false;
    }
    this.form.controls.name.setErrors({ server: message });
    return true;
  }
}
