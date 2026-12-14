import {toSignal} from '@angular/core/rxjs-interop';
import { of, switchMap, tap } from 'rxjs';
import {Component, inject, signal} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {CodelabService} from '../codelab.service';
import {ErrorMessage} from '../../../shared/components/error-message/error-message';
import {notBlank, showFieldErrors} from '../../../shared/forms/form-errors';
import {loadSignal, LoadState, toLoadState} from '../../../shared/data/load-state';
import {CourseService} from '../../courses/course.service';
import {ModuleService} from '../../modules/module.service';
import {SubmoduleService} from '../../submodules/submodule.service';
import {Module} from '../../modules/module.model';
import {Submodule} from '../../submodules/submodule.model';

// Same limits as the `codelabs` columns in the database
export const CODELAB_NAME_MAX_LENGTH = 255;
export const CODELAB_DESCRIPTION_MAX_LENGTH = 1000;
export const CODELAB_URL_MAX_LENGTH = 255;

/** State of a dropdown whose parent is not picked yet: no options, nothing loading. */
const noOptions = <T>(): LoadState<T[]> => ({ loading: false, data: [], error: null });

@Component({
  selector: 'app-create-codelab',
  imports: [ReactiveFormsModule, RouterLink, ErrorMessage],
  templateUrl: './create-codelab.html',
  styleUrl: '../../courses/create-course/create-course.scss',
})
export class CreateCodelab {
  private readonly codelabService = inject(CodelabService);
  private readonly router = inject(Router);

  protected readonly limits = {
    name: CODELAB_NAME_MAX_LENGTH,
    description: CODELAB_DESCRIPTION_MAX_LENGTH,
    url: CODELAB_URL_MAX_LENGTH,
  };

  private readonly moduleService = inject(ModuleService);
  private readonly submoduleService = inject(SubmoduleService);

  protected readonly courses = loadSignal(inject(CourseService).getCourses());

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [notBlank, Validators.maxLength(CODELAB_NAME_MAX_LENGTH)]],
    description: ['', [notBlank, Validators.maxLength(CODELAB_DESCRIPTION_MAX_LENGTH)]],
    url: ['', Validators.maxLength(CODELAB_URL_MAX_LENGTH)],
    courseId: [''], // '' = nothing picked: these three only help to find the sub-module
    moduleId: [''],
    submoduleId: [''],
  });

  protected readonly modules = toSignal(
    this.form.controls.courseId.valueChanges.pipe(
      tap(() => this.form.controls.moduleId.setValue('')),
      switchMap((courseId) =>
      courseId
      ? toLoadState(this.moduleService.getModulesForCourse(courseId))
      : of(noOptions<Module>())
      ),
    ),
    { initialValue: noOptions<Module>()},
  );

  protected readonly submodules = toSignal(
    this.form.controls.moduleId.valueChanges.pipe(
      tap(() => this.form.controls.submoduleId.setValue('')),
      switchMap((moduleId) =>
      moduleId
      ? toLoadState(this.submoduleService.getSubmodulesForModule(moduleId))
      : of(noOptions<Submodule>())
      ),
    ),
    { initialValue: noOptions<Submodule>()},
  );

  protected readonly saving = signal(false);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, description, url, submoduleId } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.codelabService
      .createCodelab({
        name: name.trim(),
        description: description.trim(),
        url: url.trim() || null,
        submoduleId: submoduleId || null,
      })
      .subscribe({
        next: (codelab) =>
          this.router.navigateByUrl('/dashboard', {
            state: { success: `Codelab "${codelab.name}" created.` },
          }),
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          if (!showFieldErrors(error, this.form.controls)) {
            this.error.set(error);
          }
        },
      });
  }

}
