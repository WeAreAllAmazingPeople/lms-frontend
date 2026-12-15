import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, Subject, throwError } from 'rxjs';
import { PostForm } from './post-form';
import { PostContentRequest } from '../discussion.model';

/*
 * PostForm doet zelf geen HTTP: het roept de `send`-functie op die de parent meegeeft.
 * In de test geven we een nep-functie mee (`vi.fn`, zoals een Mockito-mock) en kijken we:
 *  - met welke request werd ze opgeroepen?          -> expect(send).toHaveBeenCalledWith(...)
 *  - wat gaf het formulier door via (sent)?          -> de lijst `sent`
 * Met `of('saved')` doet de mock alsof de backend OK zei, met `throwError(...)` alsof het faalde,
 * en met een `Subject` kunnen we zelf kiezen WANNEER het antwoord komt (om "bezig" te testen).
 * `type(...)` en `submit()` hieronder doen wat een gebruiker doet: typen en op de knop klikken.
 */
describe('PostForm', () => {
  let fixture: ComponentFixture<PostForm<string>>;
  let el: HTMLElement;
  let send: ReturnType<typeof vi.fn<(request: PostContentRequest) => Observable<string>>>;
  let sent: string[];

  const textarea = () => el.querySelector<HTMLTextAreaElement>('textarea')!;
  const type = async (text: string) => {
    textarea().value = text;
    textarea().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const pickMood = async (label: string) => {
    el.querySelector<HTMLLabelElement>(`label[title="${label}"]`)!.click();
    await fixture.whenStable();
  };
  const submit = async () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PostForm] }).compileComponents();
    fixture = TestBed.createComponent(PostForm<string>);
    send = vi.fn(() => of('saved'));
    sent = [];
    fixture.componentRef.setInput('idPrefix', 'new-post');
    fixture.componentRef.setInput('send', send);
    fixture.componentInstance.sent.subscribe((value) => sent.push(value));
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('sends the trimmed text and the chosen mood, then clears the form', async () => {
    await type('  Stuck on step 2  ');
    await pickMood('Stuck');
    await submit();

    expect(send).toHaveBeenCalledWith({ content: 'Stuck on step 2', mood: 'STUCK' });
    expect(sent).toEqual(['saved']);
    expect(textarea().value).toBe('');
    expect(el.querySelector<HTMLInputElement>('#new-post-mood-none')!.checked).toBe(true);
  });

  it('sends no mood when none was picked: it is optional', async () => {
    await type('Done!');
    await submit();

    expect(send).toHaveBeenCalledWith({ content: 'Done!', mood: null });
  });

  it('does not send an empty text', async () => {
    await type('   ');
    await submit();

    expect(send).not.toHaveBeenCalled();
    expect(el.textContent).toContain('This field is required.');
  });

  it('allows at most 1000 characters and counts them', async () => {
    expect(textarea().getAttribute('maxlength')).toBe('1000');
    await type('Hello');

    expect(el.querySelector('.post-form__count')?.textContent).toContain('5/1000');
  });

  it('labels every mood for screen readers', () => {
    const labels = Array.from(el.querySelectorAll('.post-form__mood .visually-hidden')).map(
      (e) => e.textContent,
    );
    expect(labels).toEqual([
      'Happy',
      'Neutral',
      'Confused',
      'Frustrated',
      'Stuck',
      'Surprised',
      'Sad',
      'Celebrating',
    ]);
  });

  it('disables the button while saving', async () => {
    const pending = new Subject<string>();
    send.mockReturnValue(pending);
    await type('Hello');
    await submit();

    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
    pending.next('saved');
    pending.complete();
    await fixture.whenStable();
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });

  it('shows the backend validation message under the text and keeps the text', async () => {
    send.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: [{ field: 'content', message: 'size must be between 0 and 1000' }],
          }),
      ),
    );
    await type('Hello');
    await submit();

    expect(el.textContent).toContain('size must be between 0 and 1000');
    expect(textarea().value).toBe('Hello');
    expect(sent).toEqual([]);
  });

  it('shows other backend errors as a whole', async () => {
    send.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' })),
    );
    await type('Hello');
    await submit();

    expect(el.querySelector('.error-backend')?.textContent).toContain(
      'You do not have permission to do this.',
    );
  });

  it('only shows Cancel when asked, and emits cancelled', async () => {
    expect(el.textContent).not.toContain('Cancel');

    fixture.componentRef.setInput('cancellable', true);
    await fixture.whenStable();
    let cancelled = false;
    fixture.componentInstance.cancelled.subscribe(() => (cancelled = true));
    el.querySelector<HTMLButtonElement>('button[type="button"]')!.click();

    expect(cancelled).toBe(true);
  });
});
