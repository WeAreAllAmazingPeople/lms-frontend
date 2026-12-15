import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { config } from 'rxjs';
import { CodelabDiscussion } from './codelab-discussion';
import { postsUrl, repliesUrl } from '../discussion.service';
import { Post, PostReply } from '../discussion.model';
import { courseClassGroupsUrl } from '../../courses/course.service';
import { codelabClassGroupsUrl } from '../../codelabs/codelab.service';
import { KeycloakTestController } from '../../../../testing/keycloak-mock';

/*
 * Dit test het hele verloop van de discussie zoals de gebruiker het ziet, met nep-HTTP
 * (zie discussion.service.spec.ts voor expectOne/flush) en een nep-Keycloak voor de rol.
 * Het volgt dezelfde stappen als het schema bovenaan codelab-discussion.ts:
 *   1. klassen ophalen -> 2. eerste klas kiezen -> 3. posts ophalen -> posten / antwoorden.
 * Na elke `flush` volgt `await fixture.whenStable()`, zodat Angular de HTML bijwerkt
 * voor we erin kijken.
 *
 * De test 'does not try to load posts when there is no class' is die voor de bug van
 * `state.data?.length`: met een lege lijst klassen mag `state.data[0].id` niet uitgevoerd worden.
 */
describe('CodelabDiscussion', () => {
  const courseId = 'course-1';
  const codelabId = 'lab-1';
  let fixture: ComponentFixture<CodelabDiscussion>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const jane = { id: 'u1', displayName: 'Jane Doe', role: 'STUDENT' as const };
  const coach = { id: 'u2', displayName: 'Coach Carl', role: 'COACH' as const };
  const reply: PostReply = {
    id: 'r1',
    author: coach,
    content: 'Read the hint in step 1',
    mood: null,
    createdAt: '2026-12-11T10:05:00Z',
  };
  const post: Post = {
    id: 'p1',
    author: jane,
    content: 'Stuck on step 2',
    mood: 'STUCK',
    createdAt: '2026-12-11T10:00:00Z',
    replies: [reply],
  };
  const java = { id: 'k1', name: 'JAVA_2026_11' };
  const dotnet = { id: 'k2', name: 'DOTNET_2026_11' };

  const threads = () =>
    Array.from(el.querySelectorAll('.thread')).map((t) => ({
      content: t.querySelector(':scope > app-post-entry .post-entry__content')?.textContent,
      replies: Array.from(t.querySelectorAll('.reply-list .post-entry__content')).map(
        (r) => r.textContent,
      ),
    }));

  const type = async (selector: string, text: string) => {
    const textarea = el.querySelector<HTMLTextAreaElement>(selector)!;
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  /** With `withCourse = false` the coach opened the codelab from the library, outside a course. */
  const render = async (roles = ['STUDENT'], withCourse = true) => {
    const kc = new KeycloakTestController();
    kc.loginAs({ roles });
    await TestBed.configureTestingModule({
      imports: [CodelabDiscussion],
      providers: [provideHttpClient(), provideHttpClientTesting(), kc.providers],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CodelabDiscussion);
    if (withCourse) {
      fixture.componentRef.setInput('courseId', courseId);
    }
    fixture.componentRef.setInput('codelabId', codelabId);
    el = fixture.nativeElement;
    fixture.detectChanges();
  };

  /** The user is in one class with one thread. */
  const renderWithOneThread = async () => {
    await render();
    http.expectOne(courseClassGroupsUrl(courseId)).flush([java]);
    http.expectOne(postsUrl(java.id, codelabId)).flush([post]);
    await fixture.whenStable();
  };

  afterEach(() => http.verify());

  it('shows the posts of the only class with their replies under them', async () => {
    await render();
    expect(el.textContent).toContain('Loading classes…');

    http.expectOne(courseClassGroupsUrl(courseId)).flush([java]);
    await fixture.whenStable();
    expect(el.textContent).toContain('Loading posts…');

    const req = http.expectOne(postsUrl(java.id, codelabId));
    expect(req.request.method).toBe('GET');
    req.flush([post]);
    await fixture.whenStable();

    expect(el.textContent).toContain('Discussion of class JAVA_2026_11');
    expect(el.querySelector('select')).toBeNull();
    expect(threads()).toEqual([
      { content: 'Stuck on step 2', replies: ['Read the hint in step 1'] },
    ]);
  });

  it('shows author, coach badge and mood', async () => {
    await renderWithOneThread();

    const [postEntry, replyEntry] = Array.from(el.querySelectorAll('app-post-entry'));
    expect(postEntry.querySelector('.post-entry__author')?.textContent).toBe('Jane Doe');
    expect(postEntry.querySelector('.post-entry__coach')).toBeNull();
    expect(postEntry.querySelector('.post-entry__mood')?.getAttribute('aria-label')).toBe(
      'Mood: Stuck',
    );
    expect(replyEntry.querySelector('.post-entry__coach')?.textContent).toBe('coach');
    expect(replyEntry.querySelector('.post-entry__mood')).toBeNull();
  });

  it('lets a user in several classes pick the class whose discussion they see', async () => {
    await render();
    http.expectOne(courseClassGroupsUrl(courseId)).flush([java, dotnet]);
    http.expectOne(postsUrl(java.id, codelabId)).flush([post]);
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('select#discussion-class')!;
    expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual([
      'JAVA_2026_11',
      'DOTNET_2026_11',
    ]);

    select.value = dotnet.id;
    select.dispatchEvent(new Event('change'));
    http.expectOne(postsUrl(dotnet.id, codelabId)).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('No posts yet. Start the discussion!');
  });

  it('posts in the chosen class and adds the post at the end', async () => {
    await render();
    http.expectOne(courseClassGroupsUrl(courseId)).flush([java, dotnet]);
    http.expectOne(postsUrl(java.id, codelabId)).flush([post]);
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('select#discussion-class')!;
    select.value = dotnet.id;
    select.dispatchEvent(new Event('change'));
    http.expectOne(postsUrl(dotnet.id, codelabId)).flush([post]);
    await fixture.whenStable();

    await type('#new-post-content', 'Finished it!');
    el.querySelector<HTMLButtonElement>('.discussion__new button[type="submit"]')!.click();
    const req = http.expectOne(postsUrl(dotnet.id, codelabId));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'Finished it!', mood: null });
    req.flush({ ...post, id: 'p2', content: 'Finished it!', mood: null, replies: [] });
    await fixture.whenStable();

    expect(threads().map((t) => t.content)).toEqual(['Stuck on step 2', 'Finished it!']);
  });

  it('replies to a post and adds the reply under it', async () => {
    await renderWithOneThread();

    el.querySelector<HTMLButtonElement>('.thread__reply')!.click();
    await fixture.whenStable();
    await type('#reply-p1-content', 'Thanks!');
    el.querySelector<HTMLButtonElement>('.thread__reply-form button[type="submit"]')!.click();

    const req = http.expectOne(repliesUrl('p1'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'Thanks!', mood: null });
    req.flush({ ...reply, id: 'r2', author: jane, content: 'Thanks!' });
    await fixture.whenStable();

    expect(threads()[0].replies).toEqual(['Read the hint in step 1', 'Thanks!']);
    expect(el.querySelector('.thread__reply-form')).toBeNull(); // closed again
  });

  it('offers no reply on a reply: replies are one level deep', async () => {
    await renderWithOneThread();

    expect(el.querySelectorAll('.thread__reply')).toHaveLength(1);
    expect(el.querySelector('.reply-list .thread__reply')).toBeNull();
  });

  it('closes the reply form on cancel', async () => {
    await renderWithOneThread();

    el.querySelector<HTMLButtonElement>('.thread__reply')!.click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.thread__reply-form button[type="button"]')!.click();
    await fixture.whenStable();

    expect(el.querySelector('.thread__reply-form')).toBeNull();
  });

  it('tells a student without a class for this course that they cannot join yet', async () => {
    await render();
    http.expectOne(courseClassGroupsUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('once you are in a class that follows this course');
    expect(el.querySelector('app-post-form')).toBeNull();
  });

  it('does not try to load posts when there is no class', async () => {
    // Een fout binnen `.subscribe(...)` laat RxJS niet meteen crashen: het meldt die pas later
    // via `config.onUnhandledError`. Die vangen we hier op, zodat de test zo'n fout wél ziet.
    const errors: unknown[] = [];
    config.onUnhandledError = (error) => errors.push(error);
    try {
      await render();
      http.expectOne(courseClassGroupsUrl(courseId)).flush([]);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve)); // RxJS meldt de fout pas na een tick

      expect(errors).toEqual([]);
    } finally {
      config.onUnhandledError = null;
    }
  });

  it('tells a coach when no class follows the course', async () => {
    await render(['COACH']);
    http.expectOne(courseClassGroupsUrl(courseId)).flush([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('No class follows this course yet');
  });

  it('shows the backend error when the posts cannot be loaded', async () => {
    await render();
    http.expectOne(courseClassGroupsUrl(courseId)).flush([java]);
    http
      .expectOne(postsUrl(java.id, codelabId))
      .flush(null, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();

    expect(el.querySelector('.error-backend')?.textContent).toContain(
      'You do not have permission to do this.',
    );
    expect(el.querySelector('app-post-form')).toBeNull();
  });

  describe('coach outside a course (codelab opened from the library)', () => {
    it('lets the coach pick any class that follows the codelab and shows its discussion', async () => {
      await render(['COACH'], false);
      const req = http.expectOne(codelabClassGroupsUrl(codelabId));
      expect(req.request.method).toBe('GET');
      req.flush([dotnet, java]);
      http.expectOne(postsUrl(dotnet.id, codelabId)).flush([]);
      await fixture.whenStable();

      const select = el.querySelector<HTMLSelectElement>('select#discussion-class')!;
      expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual([
        'DOTNET_2026_11',
        'JAVA_2026_11',
      ]);

      select.value = java.id;
      select.dispatchEvent(new Event('change'));
      http.expectOne(postsUrl(java.id, codelabId)).flush([post]);
      await fixture.whenStable();

      expect(threads().map((t) => t.content)).toEqual(['Stuck on step 2']);
    });

    it('does not ask for the classes of a course', async () => {
      await render(['COACH'], false);
      http.expectOne(codelabClassGroupsUrl(codelabId)).flush([]);
      await fixture.whenStable();

      http.expectNone(courseClassGroupsUrl(courseId));
      expect(el.textContent).toContain('No class follows a course with this codelab yet');
    });
  });
});
