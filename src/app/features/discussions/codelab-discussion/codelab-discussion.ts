import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { DiscussionService } from '../discussion.service';
import { Post, PostContentRequest, PostReply } from '../discussion.model';
import { PostEntry } from '../post-entry/post-entry';
import { PostForm } from '../post-form/post-form';
import { CourseService } from '../../courses/course.service';
import { ClassGroup } from '../../classes/classes.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';

/**
 * CDD-2: de discussie onder een codelab. Dit is het "slimme" component: het haalt data op en
 * beheert de state. De kinderen (PostEntry, PostForm) tonen enkel wat ze krijgen.
 *
 * ── HET VERLOOP ──────────────────────────────────────────────────────────────────────────────
 *
 *  Pagina opent (ngOnInit)
 *     │
 *     ├─ 1. GET /api/courses/{courseId}/class-groups      -> in welke klassen kan ik discussiëren?
 *     │        coach: alle klassen van de cursus / student: enkel zijn eigen klas(sen)
 *     │
 *     ├─ 2. Kies automatisch de eerste klas  -> selectClass(...)
 *     │
 *     └─ 3. GET /api/class-groups/{klas}/codelabs/{codelab}/posts  -> toon alle posts + replies
 *
 *  Gebruiker kiest een andere klas in de dropdown   -> selectClass(...) -> opnieuw stap 3
 *  Gebruiker post iets      -> PostForm roept sendPost  -> backend -> addPost(...)   voegt toe aan de lijst
 *  Gebruiker klikt "Reply"  -> replyingTo = die post    -> HTML toont een reply-formulier onder die post
 *  Gebruiker antwoordt      -> PostForm roept sendReply -> backend -> addReply(...)  voegt toe onder de post
 *
 * Merk op: na een nieuwe post/reply halen we NIET de hele lijst opnieuw op. De backend geeft het
 * nieuwe object terug, en dat plakken we zelf achteraan de lijst. Sneller, en het scherm springt niet.
 *
 * ── STATE ────────────────────────────────────────────────────────────────────────────────────
 * Alles wat het scherm toont, staat in "signals". Een signal is een doosje met een waarde:
 *   lezen:    this.posts()
 *   zetten:   this.posts.set(nieuweWaarde)
 *   wijzigen: this.posts.update((oud) => nieuw)
 * Zodra je een signal wijzigt, werkt Angular de HTML automatisch bij.
 *
 * `LoadState<T>` (shared/data/load-state.ts) = { loading, data, error }: "nog bezig", "gelukt met
 * data", of "mislukt met fout". De HTML kiest op basis daarvan wat te tonen.
 */
@Component({
  selector: 'app-codelab-discussion',
  imports: [ErrorMessage, PostEntry, PostForm],
  templateUrl: './codelab-discussion.html',
  styleUrl: './codelab-discussion.scss',
})
export class CodelabDiscussion implements OnInit {
  // ---------------------------------------------------------------- services (zoals @Autowired)
  /** `protected` omdat de HTML `auth.isCoach()` gebruikt voor een andere melding. */
  protected readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly discussionService = inject(DiscussionService);
  /** Nodig voor `takeUntilDestroyed`: stopt lopende calls als je de pagina verlaat. */
  private readonly destroyRef = inject(DestroyRef);

  // ---------------------------------------------------------------- inputs (van codelab-detail)
  readonly courseId = input.required<string>();
  readonly codelabId = input.required<string>();

  // ---------------------------------------------------------------- state
  /** De klassen waaruit je kan kiezen. Begint als LOADING. */
  protected readonly classes = signal<LoadState<ClassGroup[]>>(LOADING);
  /** Het id van de klas waarvan we nu de discussie tonen (null = nog geen gekozen). */
  protected readonly selectedClassId = signal<string | null>(null);
  /** De gekozen klas als object (voor de naam in de HTML). Automatisch afgeleid, nooit zelf zetten. */
  protected readonly selectedClass = computed(() =>
    this.classes().data?.find((c) => c.id === this.selectedClassId()),
  );
  /** De posts van de gekozen klas. Begint als LOADING. */
  protected readonly posts = signal<LoadState<Post[]>>(LOADING);
  /**
   * Het id van de post waaronder het reply-formulier open staat (null = geen).
   * Zo staat er maximaal één reply-formulier tegelijk open. De HTML zet dit al zelf bij een klik
   * op "Reply" (`replyingTo.set(post.id)`) en bij "Cancel" (`replyingTo.set(null)`).
   */
  protected readonly replyingTo = signal<string | null>(null);

  /** De lopende posts-call, zodat we die kunnen annuleren als je snel van klas wisselt. */
  private postsRequest?: Subscription;

  /**
   * Angular roept dit één keer op, zodra de inputs (courseId, codelabId) ingevuld zijn.
   * (In de constructor zijn ze nog leeg, daarom gebeurt het hier.)
   *
   * TODO CDD-2:
   *  1. Vraag de klassen op: `this.courseService.getClassesForCourse(this.courseId())`
   *  2. Zet er `.pipe(toLoadState, takeUntilDestroyed(this.destroyRef))` achter.
   *       - toLoadState: zet het resultaat om naar { loading, data, error }
   *       - takeUntilDestroyed: stop als de gebruiker de pagina verlaat
   *     `.pipe(...)` is zoals `.stream().map(...)` in Java: je schakelt bewerkingen aan elkaar.
   *  3. `.subscribe((state) => { ... })` en daarin:
   *       a. `this.classes.set(state);`
   *       b. Als er data is en de lijst niet leeg is: kies de eerste klas met
   *          `this.selectClass(state.data[0].id)`.
   *          Let op: de subscribe wordt meerdere keren opgeroepen (eerst met LOADING, dan met
   *          de data), dus check `state.data` voor je eraan begint.
   *  Voorbeeld van dit patroon: `ngOnInit` in codelabs/codelab-detail/codelab-detail.ts.
   */
  ngOnInit(): void {
    // jouw code hier
  }

  /**
   * Toon de discussie van een (andere) klas. Wordt opgeroepen vanuit ngOnInit, en vanuit de HTML
   * wanneer de gebruiker een klas kiest in de dropdown.
   *
   * TODO CDD-2:
   *  1. `this.selectedClassId.set(classGroupId)`
   *  2. `this.replyingTo.set(null)` (een open reply-formulier hoort bij de vorige klas)
   *  3. `this.postsRequest?.unsubscribe()`
   *       Waarom? Kies je snel klas A en dan klas B, dan kan het antwoord van A later binnenkomen
   *       dan dat van B, en zou je de posts van A te zien krijgen terwijl B geselecteerd is.
   *       Door de oude call te annuleren kan dat niet. (`?.` = "enkel als het niet undefined is".)
   *  4. Start de nieuwe call en bewaar hem:
   *       this.postsRequest = this.discussionService
   *         .getPosts(classGroupId, this.codelabId())
   *         .pipe(toLoadState, takeUntilDestroyed(this.destroyRef))
   *         .subscribe((state) => this.posts.set(state));
   */
  selectClass(classGroupId: string): void {
    // jouw code hier
  }

  /*
   * De twee functies hieronder geven we mee aan <app-post-form [send]="...">.
   * Het formulier roept ze op met de ingevulde tekst + mood, en wij beslissen naar WELK endpoint
   * dat gaat. Ze zijn geschreven als "arrow function" (`= (...) => ...`) in plaats van als
   * gewone methode, omdat `this` dan blijft wijzen naar DIT component, ook al roept het
   * formulier ze op. (Bij een gewone methode zou `this` daar verloren gaan: een bekende TS/JS-valkuil.)
   */

  /**
   * TODO CDD-2: sla een nieuwe post op in de klas die nu getoond wordt.
   * Hint: `this.discussionService.createPost(this.selectedClassId()!, this.codelabId(), request)`
   *   Het `!` zegt tegen TypeScript "ik weet zeker dat dit niet null is" (het formulier staat er
   *   enkel als er een klas gekozen is).
   * Niet subscriben hier! Het formulier doet de `.subscribe`, wij geven enkel het "recept" terug.
   */
  protected readonly sendPost = (request: PostContentRequest): Observable<Post> => {
    throw new Error('TODO CDD-2: sendPost');
  };

  /**
   * TODO CDD-2: sla een reply op, op de post waarvan het reply-formulier open staat.
   * Hint: `this.discussionService.createReply(this.replyingTo()!, request)`
   */
  protected readonly sendReply = (request: PostContentRequest): Observable<PostReply> => {
    throw new Error('TODO CDD-2: sendReply');
  };

  /**
   * Opgeroepen door de HTML als het post-formulier `(sent)` afvuurt, met de post van de backend.
   *
   * TODO CDD-2: voeg de nieuwe post ACHTERAAN de lijst toe (de lijst is oudste eerst).
   * Hint: `this.updatePosts((posts) => [...posts, post]);`
   *   `[...posts, post]` = een NIEUWE array met alles uit `posts` en daarna `post`.
   *   We maken een nieuwe array i.p.v. `posts.push(post)`, omdat Angular een wijziging pas
   *   opmerkt als het signal een nieuw object krijgt (vergelijk: immutable lists in Java).
   */
  protected addPost(post: Post): void {
    // jouw code hier
  }

  /**
   * Opgeroepen door de HTML als een reply-formulier `(sent)` afvuurt.
   *
   * TODO CDD-2:
   *  1. Ga over alle posts (`posts.map(...)`, zoals `stream().map()`). Voor elke post:
   *       - is het de post met id `postId`? Geef dan een kopie terug met de reply erbij:
   *           { ...post, replies: [...post.replies, reply] }
   *         (`{ ...post, x: y }` = kopie van het object, maar met veld x vervangen door y.)
   *       - anders: geef de post ongewijzigd terug.
   *     Tip: met een ternary `voorwaarde ? a : b` (zoals in Java) past dat op één lijn.
   *     Doe dat binnen `this.updatePosts((posts) => ...)`.
   *  2. Sluit het reply-formulier: `this.replyingTo.set(null)`.
   */
  protected addReply(postId: string, reply: PostReply): void {
    // jouw code hier
  }

  /**
   * Hulpje (al af): past de lijst posts in `this.posts` aan met de functie `change`, en laat
   * `loading` en `error` ongemoeid. `{ ...state, data: ... }` = kopie van state met nieuwe data.
   * `state.data ?? []` = "state.data, of een lege lijst als die null is".
   */
  private updatePosts(change: (posts: Post[]) => Post[]): void {
    this.posts.update((state) => ({ ...state, data: change(state.data ?? []) }));
  }
}
