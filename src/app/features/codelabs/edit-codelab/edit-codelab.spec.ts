import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { EditCodelab } from './edit-codelab';
import { CodelabService } from '../codelab.service';
import { Codelab } from '../codelab.model';

describe('EditCodelab', () => {
  let fixture: ComponentFixture<EditCodelab>;
  let el: HTMLElement;
  let updateCodelab: ReturnType<typeof vi.fn>;
  let router: Router;

  const codelab: Codelab = { id: 'cl1', name: 'Arrays', description: 'Practice arrays', url: null };
  const field = (selector: string) =>
    el.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;
  const type = (selector: string, value: string) => {
    field(selector).value = value;
    field(selector).dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    (el.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  };
  const text = (selector: string) =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  const render = async (codelab$: Observable<Codelab> = of(codelab)) => {
    updateCodelab = vi.fn().mockReturnValue(of(codelab));
    await TestBed.configureTestingModule({
      imports: [EditCodelab],
      providers: [
        provideRouter([]),
        { provide: CodelabService, useValue: { getCodelab: () => codelab$, updateCodelab } },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(EditCodelab);
    fixture.componentRef.setInput('codelabId', 'cl1');
    el = fixture.nativeElement;
    await fixture.whenStable();
  };

  it('starts with the saved name, description and url', async () => {
    await render();

    expect(field('#codelab-name').value).toBe('Arrays');
    expect(field('#codelab-description').value).toBe('Practice arrays');
    expect(field('#codelab-url').value).toBe('');
  });

  it('given new details, when submitted, then saves them and goes back to the codelab', async () => {
    await render();

    type('#codelab-name', 'Arrays and lists');
    type('#codelab-url', 'https://example.com');
    await submit();

    expect(updateCodelab).toHaveBeenCalledWith('cl1', {
      name: 'Arrays and lists',
      description: 'Practice arrays',
      url: 'https://example.com',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/codelabs', 'cl1']);
  });

  it('given a blank name, when submitted, then shows an error and saves nothing', async () => {
    await render();

    type('#codelab-name', '   ');
    await submit();

    expect(updateCodelab).not.toHaveBeenCalled();
    expect(text('.invalid-feedback')).toBe('This field is required.');
  });

  it('given the backend rejects a field, when submitted, then shows its message under that field', async () => {
    await render();
    updateCodelab.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: [{ field: 'description', message: 'must not be blank' }],
          }),
      ),
    );

    await submit();

    expect(text('.invalid-feedback')).toBe('must not be blank');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('given the codelab does not exist, when opened, then shows the error and no form', async () => {
    await render(
      throwError(
        () => new HttpErrorResponse({ status: 404, error: { detail: 'Codelab not found' } }),
      ),
    );

    expect(text('.error-backend')).toContain('Codelab not found');
    expect(el.querySelector('form')).toBeNull();
  });
});
