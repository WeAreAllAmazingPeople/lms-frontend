import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateCodelab } from './create-codelab';
import { CodelabService } from '../codelab.service';
import { CourseService } from '../../courses/course.service';
import { ModuleService } from '../../modules/module.service';
import { SubmoduleService } from '../../submodules/submodule.service';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

describe('CreateCodelab', () => {
  let fixture: ComponentFixture<CreateCodelab>;
  let el: HTMLElement;
  let createCodelab: ReturnType<typeof vi.fn>;
  let getModulesForCourse: ReturnType<typeof vi.fn>;
  let router: Router;

  const type = (selector: string, value: string) => {
    const input = el.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const pick = async (selector: string, value: string) => {
    const select = el.querySelector(selector) as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable(); // let the next dropdown appear
  };
  const options = (selector: string) =>
    Array.from(el.querySelectorAll(`${selector} option`)).map((o) => o.textContent?.trim());
  const submit = async () => {
    (el.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    createCodelab = vi.fn().mockReturnValue(of({ id: 'cl1', name: 'Arrays' }));
    getModulesForCourse = vi.fn().mockReturnValue(of([{ id: 'm1', name: 'Java Fundamentals' }]));
    await TestBed.configureTestingModule({
      imports: [CreateCodelab],
      providers: [
        provideRouter([]),
        { provide: CodelabService, useValue: { createCodelab } },
        {
          provide: CourseService,
          useValue: { getCourses: () => of([{ id: 'c1', name: 'Java Backend' }]) },
        },
        { provide: ModuleService, useValue: { getModulesForCourse } },
        {
          provide: SubmoduleService,
          useValue: { getSubmodulesForModule: () => of([{ id: 's1', name: 'OOP' }]) },
        },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(CreateCodelab);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('given a name and a description only, creates a codelab without a sub-module', async () => {
    type('#codelab-name', '  Arrays ');
    type('#codelab-description', 'Practice arrays');
    await submit();

    expect(createCodelab).toHaveBeenCalledWith({
      name: 'Arrays',
      description: 'Practice arrays',
      url: null,
      submoduleId: null,
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard', {
      state: { success: 'Codelab "Arrays" created.' },
    });
  });

  it("shows the module dropdown only once a course is picked, with that course's modules", async () => {
    expect(el.querySelector('#codelab-module')).toBeNull();

    await pick('#codelab-course', 'c1');

    expect(getModulesForCourse).toHaveBeenCalledWith('c1');
    expect(options('#codelab-module')).toEqual(['Pick a module', 'Java Fundamentals']);
  });

  it('given a picked sub-module, links the codelab to it', async () => {
    type('#codelab-name', 'Arrays');
    type('#codelab-description', 'Practice arrays');
    await pick('#codelab-course', 'c1');
    await pick('#codelab-module', 'm1');
    await pick('#codelab-submodule', 's1');
    await submit();

    expect(createCodelab).toHaveBeenCalledWith(expect.objectContaining({ submoduleId: 's1' }));
  });

  it('given another course is picked, forgets the module and the sub-module', async () => {
    await pick('#codelab-course', 'c1');
    await pick('#codelab-module', 'm1');
    await pick('#codelab-course', '');

    expect(el.querySelector('#codelab-module')).toBeNull();
    expect(el.querySelector('#codelab-submodule')).toBeNull();
  });

  it('given a blank name and description, shows errors and saves nothing', async () => {
    await submit();

    expect(createCodelab).not.toHaveBeenCalled();
    expect(el.querySelectorAll('.invalid-feedback').length).toBe(2);
  });
});
