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
  // ---------------------------------------------------------------- inputs (van de parent naar hier)

  /** Maakt de HTML-id's uniek: er kunnen meerdere formulieren tegelijk op de pagina staan. */
  readonly idPrefix = input.required<string>();
  /** Tekst boven het tekstvak; `input('Your post')` = optioneel, met 'Your post' als standaard. */
  readonly label = input('Your post');
  readonly submitLabel = input('Post');
  /** Toont een "Cancel"-knop (enkel bij een reply). */
  readonly cancellable = input(false);
  /** De functie die het verzoek naar de backend stuurt (zie uitleg bovenaan). */
  readonly send = input.required<(request: PostContentRequest) => Observable<T>>();

  // ---------------------------------------------------------------- outputs (van hier naar de parent)

  /** Afvuren met `this.sent.emit(opgeslagenObject)` zodra de backend "OK" zei. */
  readonly sent = output<T>();
  /** Afvuren met `this.cancelled.emit()` als op Cancel geklikt wordt (gebeurt al in de HTML). */
  readonly cancelled = output<void>();

  // ---------------------------------------------------------------- state van het formulier

  protected readonly moods = MOODS;
  protected readonly maxLength = POST_CONTENT_MAX_LENGTH;

  /**
   * Het formulier zelf (Angular "reactive forms"). Twee velden:
   *  - content: tekst, standaard '', niet leeg (`notBlank`) en max 1000 tekens.
   *    Zelfde regels als `@NotBlank @Size(max = 1000)` in de backend.
   *  - mood:    een Mood of null, standaard null (= geen mood gekozen).
   * De HTML koppelt hieraan met `formControlName="content"` en `formControlName="mood"`.
   */
  protected readonly form = inject(NonNullableFormBuilder).group({
    content: ['', [notBlank, Validators.maxLength(POST_CONTENT_MAX_LENGTH)]],
    mood: new FormControl<Mood | null>(null),
  });

  /**
   * De huidige tekst als signal. `valueChanges` is een Observable die een nieuwe waarde geeft
   * bij elke toetsaanslag; `toSignal` maakt er een signal van zodat we er `computed` op kunnen doen.
   */
  private readonly content = toSignal(this.form.controls.content.valueChanges, {
    initialValue: '',
  });

  /**
   * TODO CDD-2: het aantal getypte tekens, voor de teller "123/1000 characters".
   * Hint: `this.content()` geeft de tekst; een string heeft `.length` (zonder haakjes).
   */
  protected readonly length = computed(() => 0); // <- `0` vervangen

  /** true terwijl we op de backend wachten: de HTML zet dan de knop uit (geen dubbele posts). */
  protected readonly saving = signal(false);
  /** De fout van de backend, als die er is; de HTML toont die met <app-error-message>. */
  protected readonly error = signal<HttpErrorResponse | null>(null);

  /**
   * Wordt opgeroepen als op de submit-knop geklikt wordt (`(ngSubmit)="submit()"` in de HTML).
   *
   * TODO CDD-2: schrijf de stappen hieronder uit.
   *
   *  1. Is het formulier ongeldig (`this.form.invalid`)?
   *     -> `this.form.markAllAsTouched()` (dan worden de foutmeldingen zichtbaar) en `return`.
   *
   *  2. Haal de waarden uit het formulier:
   *       const { content, mood } = this.form.getRawValue();
   *     (Dit heet "destructuring": het maakt twee variabelen `content` en `mood` uit het object.)
   *
   *  3. Zet de state op "bezig": `this.saving.set(true)` en `this.error.set(null)`.
   *     (Een signal zet je met `.set(waarde)` en lees je met `()`.)
   *
   *  4. Roep de meegegeven functie op en abonneer je op het resultaat:
   *       this.send()({ content: content.trim(), mood }).subscribe({
   *         next: (saved) => { ... },                        // backend zei OK
   *         error: (error: HttpErrorResponse) => { ... },    // backend gaf een fout
   *       });
   *     Let op de dubbele haakjes: `this.send()` leest het signal (= de functie), en de tweede
   *     `(...)` roept die functie op met de request. Pas door `.subscribe` vertrekt de HTTP-call!
   *
   *  5. In `next`:  saving terug op false, `this.form.reset()` (formulier leegmaken),
   *                 en `this.sent.emit(saved)` zodat de parent de nieuwe post/reply kan tonen.
   *
   *  6. In `error`: saving terug op false. Daarna:
   *       if (!showFieldErrors(error, this.form.controls)) { this.error.set(error); }
   *     `showFieldErrors` zet validatiefouten (400) van de backend onder het juiste veld; lukt dat
   *     niet (bv. 403), dan tonen we de fout als geheel.
   */
  submit(): void {
    // jouw code hier
  }
}
