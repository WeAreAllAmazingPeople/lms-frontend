import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { SubmoduleService } from '../submodule.service';
import { Router, RouterLink } from '@angular/router';
import {
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { notBlank, showFieldErrors } from '../../../shared/forms/form-errors';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { loadSignal } from '../../../shared/data/load-state';
import { ModuleService } from '../../modules/module.service';

export const SUBMODULE_NAME_MAX_LENGTH = 255;

@Component({
  imports: [ErrorMessage, FormsModule, ReactiveFormsModule, RouterLink],
  selector: 'app-create-submodule',
  styleUrl: '../../courses/create-course/create-course.scss',
  templateUrl: './create-submodule.html',
})
export class CreateSubmodule implements OnInit {
  private readonly submoduleService = inject(SubmoduleService);
  private readonly router = inject(Router);

  readonly moduleId = input<string>();

  protected readonly modules = loadSignal(inject(ModuleService).getModules());
  protected readonly maxLength = SUBMODULE_NAME_MAX_LENGTH;
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [notBlank, Validators.maxLength(SUBMODULE_NAME_MAX_LENGTH)]],
    moduleId: [''], // '' = no module (yet)
  });
  /** Back to the module the coach came from, or to the dashboard. */
  protected readonly backLink = computed(() => {
    const moduleId = this.moduleId();
    return moduleId ? ['/modules', moduleId] : ['/dashboard'];
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  ngOnInit(): void {
    // Coming from a module page: that module is already chosen in the dropdown.
    this.form.controls.moduleId.setValue(this.moduleId() ?? '');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, moduleId } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.submoduleService
      .createSubmodule({ name: name.trim(), moduleId: moduleId || null })
      .subscribe({
        next: () => this.router.navigate(this.backLink()),
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          if (!showFieldErrors(error, this.form.controls)) {
            this.error.set(error);
          }
        },
      });
  }
}
