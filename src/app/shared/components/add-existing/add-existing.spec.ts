import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, Subject, throwError } from 'rxjs';
import { AddExisting, NamedItem } from './add-existing';

describe('AddExisting', () => {
  let fixture: ComponentFixture<AddExisting>;
  let el: HTMLElement;
  let link: ReturnType<typeof vi.fn>;

  const library: NamedItem[] = [
    { id: 'm1', name: 'Java Basics' },
    { id: 'm2', name: 'Spring Boot' },
  ];

  const render = async (options: () => Observable<NamedItem[]> = () => of(library)) => {
    fixture = TestBed.createComponent(AddExisting);
    fixture.componentRef.setInput('kind', 'module');
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('link', link);
    fixture.componentRef.setInput('excludeIds', ['m1']);
    el = fixture.nativeElement;
    await fixture.whenStable();
  };

  const button = (text: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(text))!;
  const options = () => Array.from(el.querySelectorAll('option')).map((o) => o.textContent?.trim());
  const choose = async (id: string) => {
    const select = el.querySelector('select') as HTMLSelectElement;
    select.value = id;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };
  const openPicker = async () => {
    button('Add existing module').click();
    await fixture.whenStable();
  };

  beforeEach(() => {
    link = vi.fn(() => of(undefined));
  });

  it('offers only the items that are not added yet, and links the chosen one', async () => {
    await render();
    const added = vi.fn();
    fixture.componentInstance.added.subscribe(added);

    await openPicker();
    expect(options()).toEqual(['Choose a module…', 'Spring Boot']);
    expect(button('Add').disabled).toBe(true);

    await choose('m2');
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(link).toHaveBeenCalledWith('m2');
    expect(added).toHaveBeenCalledWith({ id: 'm2', name: 'Spring Boot' });
    expect(el.querySelector('form')).toBeNull();
  });

  it('shows a loading option until the library has loaded', async () => {
    const items = new Subject<NamedItem[]>();
    await render(() => items);
    await openPicker();
    expect(options()).toEqual(['Loading…']);

    items.next(library);
    await fixture.whenStable();
    expect(options()).toEqual(['Choose a module…', 'Spring Boot']);
  });

  it('says so when every item is already added', async () => {
    await render(() => of([library[0]]));
    await openPicker();
    expect(el.querySelector('.add-existing__empty')?.textContent).toContain(
      'Every module is already added.',
    );
  });

  it('shows the backend error when loading or linking fails, and closes on cancel', async () => {
    const forbidden = new HttpErrorResponse({ status: 403, statusText: 'Forbidden' });
    await render(() => throwError(() => forbidden));
    await openPicker();
    expect(el.querySelector('.alert')).not.toBeNull();

    button('Cancel').click();
    await fixture.whenStable();
    expect(el.querySelector('form')).toBeNull();
  });

  it('keeps the picker open with the error when linking fails', async () => {
    link = vi.fn(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await render();
    await openPicker();
    await choose('m2');
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(el.querySelector('form')).not.toBeNull();
    expect(el.querySelector('.alert')).not.toBeNull();
  });
});
