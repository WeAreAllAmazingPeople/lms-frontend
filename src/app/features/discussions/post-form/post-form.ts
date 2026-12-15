import { Component, computed, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { Mood, POST_CONTENT_MAX_LENGTH, PostContentRequest } from '../discussion.model';
import { MOODS } from '../moods';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { notBlank, showFieldErrors } from '../../../shared/forms/form-errors';

/**
 * CDD-2: het formulier "tekst (max 1000 tekens) + optionele mood".
 * Wordt op twee plaatsen gebruikt: onderaan voor een NIEUWE POST, en onder een post voor een REPLY.
 *
 * Hoe weet het formulier of het een post of een reply moet opslaan? Dat weet het NIET.
 * De parent geeft een functie mee (`send`) die zegt HOE er opgeslagen wordt. Het formulier roept
 * die gewoon op. In Java zou je dit doen met een `Function<PostContentRequest, Observable<T>>`
 * als constructor-parameter: zelfde idee.
 *
 * `<T>` is een generic, net als in Java: T = Post bij een nieuwe post, T = PostReply bij een reply.
 *
 * Gebruik in HTML (zie codelab-discussion.html):
 *   <app-post-form idPrefix="new-post" [send]="sendPost" (sent)="addPost($event)" />
 *     [send]  = invoer: de functie die opslaat
 *     (sent)  = uitvoer: een "event" dat het formulier afvuurt met wat de backend teruggaf
 */
@Component({
  selector: 'app-post-form',
  imports: [ReactiveFormsModule, ErrorMessage],
  templateUrl: './post-form.html',
  styleUrl: './post-form.scss',
})
export class PostForm<T> {
  readonly idPrefix = input.required<string>();
  readonly label = input('Your post');
  readonly submitLabel = input('Post');
  readonly cancellable = input(false);
  readonly send = input.required<(request: PostContentRequest) => Observable<T>>();

  readonly sent = output<T>();
  readonly cancelled = output<void>();

  protected readonly moods = MOODS;
  protected readonly maxLength = POST_CONTENT_MAX_LENGTH;

  protected readonly form = inject(NonNullableFormBuilder).group({
    content: ['', [notBlank, Validators.maxLength(POST_CONTENT_MAX_LENGTH)]],
    mood: new FormControl<Mood | null>(null),
  });

  private readonly content = toSignal(this.form.controls.content.valueChanges, {
    initialValue: '',
  });

  protected readonly length = computed(() => this.content().length); // <- `0` vervangen

  protected readonly saving = signal(false);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { content, mood } = this.form.getRawValue();

    this.saving.set(true);
    this.error.set(null);

    this.send()({ content: content.trim(), mood }).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.form.reset();
        this.sent.emit(saved);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (!showFieldErrors(error, this.form.controls)) {
          this.error.set(error);
        }
      },
    });
  }
}
