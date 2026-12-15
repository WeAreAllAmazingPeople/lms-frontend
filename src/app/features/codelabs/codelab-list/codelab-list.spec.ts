import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { CodelabList } from './codelab-list';
import { CodelabService } from '../codelab.service';
import { Codelab } from '../codelab.model';

describe('CodelabList', () => {
  let fixture: ComponentFixture<CodelabList>;
  let el: HTMLElement;

  const codelab = (id: string, name: string): Codelab => ({ id, name, description: '', url: null });
  const items = () =>
    Array.from(el.querySelectorAll<HTMLAnchorElement>('.overview-page__item')).map((a) => [
      a.textContent?.trim(),
      a.getAttribute('href'),
    ]);

  const render = async (codelabs: Observable<Codelab[]>) => {
    await TestBed.configureTestingModule({
      imports: [CodelabList],
      providers: [
        provideRouter([]),
        { provide: CodelabService, useValue: { getCodelabs: () => codelabs } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CodelabList);
    el = fixture.nativeElement;
    await fixture.whenStable();
  };

  it('lists all codelabs, each linked to its detail page', async () => {
    await render(of([codelab('cl1', 'Arrays'), codelab('cl2', 'Loops')]));

    expect(items()).toEqual([
      ['Arrays', '/codelabs/cl1'],
      ['Loops', '/codelabs/cl2'],
    ]);
  });

  it('filters the codelabs on their name', async () => {
    await render(of([codelab('cl1', 'Arrays'), codelab('cl2', 'Loops')]));

    const input = el.querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = ' loo';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(items().map(([name]) => name)).toEqual(['Loops']);

    input.value = 'xyz';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(el.textContent).toContain('No codelabs match this filter.');
  });

  it('given no codelabs, says so', async () => {
    await render(of([]));

    expect(el.textContent).toContain('There are no codelabs yet.');
  });

  it('given the backend fails, shows the error', async () => {
    await render(throwError(() => new HttpErrorResponse({ status: 0 })));

    expect(el.querySelector('app-error-message')?.textContent).toContain(
      'Cannot reach the server.',
    );
  });
});
