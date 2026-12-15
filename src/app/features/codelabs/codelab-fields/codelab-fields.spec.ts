import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import {
  CODELAB_DESCRIPTION_MAX_LENGTH,
  CODELAB_NAME_MAX_LENGTH,
  CODELAB_URL_MAX_LENGTH,
  codelabDetailsForm,
  toCodelabDetails,
} from './codelab-fields';

describe('codelab fields', () => {
  let fb: NonNullableFormBuilder;

  beforeEach(() => {
    fb = TestBed.inject(NonNullableFormBuilder);
  });

  describe('codelabDetailsForm', () => {
    it('given no codelab, starts empty and invalid', () => {
      const form = codelabDetailsForm(fb);

      expect(form.getRawValue()).toEqual({ name: '', description: '', url: '' });
      expect(form.valid).toBe(false);
    });

    it('given a codelab, starts with its values and an empty url instead of null', () => {
      const form = codelabDetailsForm(fb, {
        id: 'cl1',
        name: 'Arrays',
        description: 'Practice arrays',
        url: null,
      });

      expect(form.getRawValue()).toEqual({
        name: 'Arrays',
        description: 'Practice arrays',
        url: '',
      });
      expect(form.valid).toBe(true);
    });

    it('rejects a name or description of only spaces, but not an empty url', () => {
      const form = codelabDetailsForm(fb);
      form.setValue({ name: '   ', description: '   ', url: '' });

      expect(form.controls.name.hasError('required')).toBe(true);
      expect(form.controls.description.hasError('required')).toBe(true);
      expect(form.controls.url.valid).toBe(true);
    });

    it('rejects values longer than the database columns', () => {
      const form = codelabDetailsForm(fb);
      form.setValue({
        name: 'a'.repeat(CODELAB_NAME_MAX_LENGTH + 1),
        description: 'a'.repeat(CODELAB_DESCRIPTION_MAX_LENGTH + 1),
        url: 'a'.repeat(CODELAB_URL_MAX_LENGTH + 1),
      });

      expect(form.controls.name.hasError('maxlength')).toBe(true);
      expect(form.controls.description.hasError('maxlength')).toBe(true);
      expect(form.controls.url.hasError('maxlength')).toBe(true);
    });
  });

  describe('toCodelabDetails', () => {
    it('trims the text and sends a blank url as null', () => {
      const form = codelabDetailsForm(fb);
      form.setValue({ name: '  Arrays ', description: ' Practice arrays ', url: '   ' });

      expect(toCodelabDetails(form)).toEqual({
        name: 'Arrays',
        description: 'Practice arrays',
        url: null,
      });
    });

    it('keeps a filled-in url, trimmed', () => {
      const form = codelabDetailsForm(fb);
      form.setValue({
        name: 'Arrays',
        description: 'Practice arrays',
        url: ' https://example.com ',
      });

      expect(toCodelabDetails(form).url).toBe('https://example.com');
    });
  });
});
