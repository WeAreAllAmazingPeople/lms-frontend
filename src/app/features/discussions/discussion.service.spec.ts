import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DiscussionService, postsUrl, repliesUrl } from './discussion.service';
import { Post, PostReply } from './discussion.model';

/*
 * Een service testen zonder echte backend:
 *  - provideHttpClientTesting() vervangt de echte HTTP door een nep-versie die niets verstuurt.
 *  - http.expectOne(url)  -> "er moet precies één request naar deze url vertrokken zijn"
 *  - req.flush(data)      -> doe alsof de backend `data` terugstuurt
 *  - http.verify()        -> na elke test: er mag geen request onbeantwoord zijn
 * Zo testen we: gaat de juiste methode (GET/POST) met de juiste body naar de juiste URL?
 */
describe('DiscussionService', () => {
  let service: DiscussionService;
  let http: HttpTestingController;

  const author = { id: 'u1', displayName: 'Jane Doe', role: 'STUDENT' as const };
  const reply: PostReply = {
    id: 'r1',
    author,
    content: 'Me too',
    mood: null,
    createdAt: '2026-12-11T10:00:00Z',
  };
  const post: Post = { ...reply, id: 'p1', content: 'Stuck on step 2', mood: 'STUCK', replies: [] };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DiscussionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('calls the same URLs as the backend controllers', () => {
    // Literal on purpose: if someone changes the URLs by mistake, this test fails.
    expect(postsUrl('k1', 'l1')).toBe('/api/class-groups/k1/codelabs/l1/posts');
    expect(repliesUrl('p1')).toBe('/api/posts/p1/replies');
  });

  it('gets the discussion of a codelab within a class', () => {
    let result: Post[] | undefined;

    service.getPosts('k1', 'l1').subscribe((r) => (result = r));
    const req = http.expectOne('/api/class-groups/k1/codelabs/l1/posts');
    req.flush([post]);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual([post]);
  });

  it('creates a post with its content and mood', () => {
    let result: Post | undefined;

    service
      .createPost('k1', 'l1', { content: 'Stuck on step 2', mood: 'STUCK' })
      .subscribe((r) => (result = r));
    const req = http.expectOne('/api/class-groups/k1/codelabs/l1/posts');
    req.flush(post);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'Stuck on step 2', mood: 'STUCK' });
    expect(result).toEqual(post);
  });

  it('creates a reply to a post', () => {
    let result: PostReply | undefined;

    service.createReply('p1', { content: 'Me too', mood: null }).subscribe((r) => (result = r));
    const req = http.expectOne('/api/posts/p1/replies');
    req.flush(reply);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'Me too', mood: null });
    expect(result).toEqual(reply);
  });
});
