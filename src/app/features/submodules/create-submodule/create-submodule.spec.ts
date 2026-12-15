import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CreateSubmodule } from './create-submodule';
import { SubmoduleService } from '../submodule.service';
import { ModuleService } from '../../modules/module.service';

describe('CreateSubmodule', () => {
  let fixture: ComponentFixture<CreateSubmodule>;
  let el: HTMLElement;
  let createSubmodule: ReturnType<typeof vi.fn>;
  let getModules: ReturnType<typeof vi.fn>;
  let router: Router;

  const text = (selector: string) =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const moduleSelect = () => el.querySelector('#submodule-module') as HTMLSelectElement;
  const fill = (name: string, moduleId?: string) => {
    const input = el.querySelector('#submodule-name') as HTMLInputElement;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    if (moduleId !== undefined) {
      moduleSelect().value = moduleId;
      moduleSelect().dispatchEvent(new Event('change'));
    }
  };
  const submit = async () => {
    (el.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  };
  const cancelHref = () =>
    Array.from(el.querySelectorAll('a'))
      .find((a) => a.textContent?.includes('Cancel'))
      ?.getAttribute('href');

  /**
   * Opens the page like the router would.
   * With a moduleId: /modules/:moduleId/sub-modules/new (from a module page).
   * Without: /sub-modules/new (from the dashboard), where the input stays undefined.
   */
  const render = async (moduleId?: string) => {
    fixture = TestBed.createComponent(CreateSubmodule);
    if (moduleId) {
      fixture.componentRef.setInput('moduleId', moduleId);
    }
    el = fixture.nativeElement;
    await fixture.whenStable();
  };

  beforeEach(async () => {
    // Fake services: no HTTP, and each test decides what the "backend" answers.
    createSubmodule = vi
      .fn()
      .mockReturnValue(of({ id: 's1', name: 'Object-Oriented Programming' }));
    getModules = vi.fn().mockReturnValue(
      of([
        { id: 'm1', name: 'Java Fundamentals' },
        { id: 'm2', name: 'Spring Boot' },
      ]),
    );
    await TestBed.configureTestingModule({
      imports: [CreateSubmodule],
      providers: [
        provideRouter([]),
        { provide: SubmoduleService, useValue: { createSubmodule } },
        { provide: ModuleService, useValue: { getModules } },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  describe('opened from a module page', () => {
    beforeEach(() => render('m1'));

    it('has that module already chosen in the dropdown', () => {
      expect(moduleSelect().value).toBe('m1');
    });

    it('given a name, creates the sub-module in this module and goes back to it (SUB-1)', async () => {
      fill('  Object-Oriented Programming ');
      await submit();

      expect(createSubmodule).toHaveBeenCalledWith({
        name: 'Object-Oriented Programming',
        moduleId: 'm1',
      });
      expect(router.navigate).toHaveBeenCalledWith(['/modules', 'm1']);
    });

    it('links Cancel back to the module overview', () => {
      expect(cancelHref()).toBe('/modules/m1');
    });
  });

  describe('opened from the dashboard', () => {
    beforeEach(() => render());

    it('offers every module, and no module, in the dropdown', () => {
      const options = Array.from(moduleSelect().options).map((o) => o.textContent?.trim());
      expect(options).toEqual([
        'No module yet – link it later',
        'Java Fundamentals',
        'Spring Boot',
      ]);
      expect(moduleSelect().value).toBe('');
    });

    it('given only a name, creates a sub-module without a module and goes back to the dashboard', async () => {
      fill('Object-Oriented Programming');
      await submit();

      expect(createSubmodule).toHaveBeenCalledWith({
        name: 'Object-Oriented Programming',
        moduleId: null,
      });
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('given a module, creates the sub-module linked to that module', async () => {
      fill('Object-Oriented Programming', 'm2');
      await submit();

      expect(createSubmodule).toHaveBeenCalledWith({
        name: 'Object-Oriented Programming',
        moduleId: 'm2',
      });
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('links Cancel back to the dashboard', () => {
      expect(cancelHref()).toBe('/dashboard');
    });
  });

  describe('errors', () => {
    beforeEach(() => render('m1'));

    it('given a blank name, shows an error and saves nothing', async () => {
      fill('   ');
      await submit();

      expect(createSubmodule).not.toHaveBeenCalled();
      expect(text('.invalid-feedback')).toBe('This field is required.');
    });

    it('given the backend rejects the name, shows its message under the field', async () => {
      createSubmodule.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: [{ field: 'name', message: 'must not be blank' }],
            }),
        ),
      );
      fill('Object-Oriented Programming');
      await submit();

      expect(router.navigate).not.toHaveBeenCalled();
      expect(text('.invalid-feedback')).toBe('must not be blank');
    });

    it('given another error, shows it and lets the coach try again', async () => {
      createSubmodule.mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 404, error: { detail: 'Module not found' } }),
        ),
      );
      fill('Object-Oriented Programming');
      await submit();

      expect(router.navigate).not.toHaveBeenCalled();
      expect(text('.error-backend')).toContain('Module not found');
      expect((el.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it('shows an error under the dropdown when the modules cannot be loaded', async () => {
    getModules.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: { detail: 'Server down' } })),
    );
    await render();

    expect(text('.error-backend')).toContain('Server down');
    expect(Array.from(moduleSelect().options)).toHaveLength(1);
  });
});
