import { Component, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { notBlank } from '../../../shared/forms/form-errors';
import { Codelab, UpdateCodelabRequest } from '../codelab.model';

// Same limits as the `codelabs` columns in the database
export const CODELAB_NAME_MAX_LENGTH = 255;
export const CODELAB_DESCRIPTION_MAX_LENGTH = 1000;
export const CODELAB_URL_MAX_LENGTH = 255;

/** The codelab's own fields, with the same rules on the create and the edit page. */
export const codelabDetailsForm = (fb: NonNullableFormBuilder, codelab?: Codelab) =>
  fb.group({
    name: [codelab?.name ?? '', [notBlank, Validators.maxLength(CODELAB_NAME_MAX_LENGTH)]],
    description: [
      codelab?.description ?? '',
      [notBlank, Validators.maxLength(CODELAB_DESCRIPTION_MAX_LENGTH)],
    ],
    url: [codelab?.url ?? '', Validators.maxLength(CODELAB_URL_MAX_LENGTH)],
  });

export type CodelabDetailsForm = ReturnType<typeof codelabDetailsForm>;

/** What the backend expects: trimmed text, and `null` instead of an empty url. */
export const toCodelabDetails = (form: CodelabDetailsForm): UpdateCodelabRequest => {
  const { name, description, url } = form.getRawValue();
  return { name: name.trim(), description: description.trim(), url: url.trim() || null };
};

/**
 * Name, description and url of a codelab: the part of the form that the create page (COD-1)
 * and the edit page (COD-2) share. The page owns the form group and passes it in.
 */
@Component({
  selector: 'app-codelab-fields',
  imports: [ReactiveFormsModule, ErrorMessage],
  templateUrl: './codelab-fields.html',
})
export class CodelabFields {
  readonly group = input.required<CodelabDetailsForm>();

  protected readonly limits = {
    name: CODELAB_NAME_MAX_LENGTH,
    description: CODELAB_DESCRIPTION_MAX_LENGTH,
    url: CODELAB_URL_MAX_LENGTH,
  };
}
