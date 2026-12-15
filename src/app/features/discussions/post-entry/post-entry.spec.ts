import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PostEntry } from './post-entry';
import { PostReply } from '../discussion.model';

/*
 * Een component testen gaat altijd zo:
 *  1. TestBed.configureTestingModule(...)  -> een mini-Angular-app opzetten met enkel dit component
 *  2. TestBed.createComponent(...)         -> het component aanmaken (de "fixture" houdt het vast)
 *  3. setInput(...)                        -> inputs geven, zoals de parent dat met [entry]="..." doet
 *  4. await fixture.whenStable()           -> Angular de HTML laten bijwerken
 *  5. in de HTML (`el`) kijken of het juiste getoond wordt
 * PostEntry doet geen HTTP-calls, dus er is hier geen HttpTestingController nodig.
 */
describe('PostEntry', () => {
  let fixture: ComponentFixture<PostEntry>;
  let el: HTMLElement;

  const entry: PostReply = {
    id: 'r1',
    author: { id: 'u1', displayName: 'Jane Doe', role: 'STUDENT' },
    content: 'Line one\nLine two',
    mood: 'CONFUSED',
    createdAt: '2026-12-11T10:00:00Z',
  };

  /** Toont `value` en wacht tot de HTML bijgewerkt is. */
  const render = async (value: PostReply) => {
    fixture.componentRef.setInput('entry', value);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PostEntry] }).compileComponents();
    fixture = TestBed.createComponent(PostEntry);
    el = fixture.nativeElement;
  });

  it('shows the author, the text and the time', async () => {
    await render(entry);

    expect(el.querySelector('.post-entry__author')?.textContent).toBe('Jane Doe');
    expect(el.querySelector('.post-entry__content')?.textContent).toBe('Line one\nLine two');
    expect(el.querySelector('time')?.getAttribute('datetime')).toBe('2026-12-11T10:00:00Z');
  });

  it('shows the mood as emoji, with a label for screen readers', async () => {
    await render(entry);

    const mood = el.querySelector('.post-entry__mood');
    expect(mood?.textContent).toBe('😕');
    expect(mood?.getAttribute('aria-label')).toBe('Mood: Confused');
  });

  it('shows no mood when there is none', async () => {
    await render({ ...entry, mood: null });

    expect(el.querySelector('.post-entry__mood')).toBeNull();
  });

  it('only shows the coach badge for a coach', async () => {
    await render(entry);
    expect(el.querySelector('.post-entry__coach')).toBeNull();

    await render({ ...entry, author: { ...entry.author, role: 'COACH' } });
    expect(el.querySelector('.post-entry__coach')?.textContent).toBe('coach');
  });
});
