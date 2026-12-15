import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CodelabStatus } from './codelab-status';
import { codelabProgressUrl, myCourseProgressUrl } from '../progress.service';
import { CourseProgress, ProgressStatus } from '../progress.model';

describe('CodelabStatus', () => {
  let fixture: ComponentFixture<CodelabStatus>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const progressWith = (status: ProgressStatus): CourseProgress => ({
    done: 0,
    total: 1,
    modules: [
      {
        moduleId: 'm1',
        done: 0,
        total: 1,
        submodules: [{ submoduleId: 's1', done: 0, total: 1, codelabs: [{ codelabId: 'cl1', status }] }],
      },
    ],
  });
  const select = () => el.querySelector('select') as HTMLSelectElement;
  const message = () => el.querySelector('.codelab-status__message')?.textContent?.trim();
  const choose = async (status: ProgressStatus) => {
    select().value = status;
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [CodelabStatus],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CodelabStatus);
    fixture.componentRef.setInput('courseId', 'c1');
    fixture.componentRef.setInput('codelabId', 'cl1');
    el = fixture.nativeElement;
    fixture.detectChanges(); // runs ngOnInit

    http.expectOne(myCourseProgressUrl('c1')).flush(progressWith('BUSY'));
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('shows the saved status of the codelab', () => {
    expect(select().value).toBe('BUSY');
    expect(select().options).toHaveLength(7);
  });

  it('saves a new status right away and shows it is saved', async () => {
    await choose('DONE');

    const req = http.expectOne(codelabProgressUrl('c1', 'cl1'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ status: 'DONE' });
    expect(message()).toBe('Saving…');

    req.flush({ codelabId: 'cl1', status: 'DONE', updatedAt: '2026-12-15T13:00:00Z' });
    await fixture.whenStable();

    expect(message()).toBe('Saved');
    expect(fixture.componentInstance.status()).toBe('DONE');
    expect(el.querySelector('.codelab-status--done')).not.toBeNull();
  });

  it('goes back to the saved status and shows the error when saving fails', async () => {
    await choose('DONE');

    http
      .expectOne(codelabProgressUrl('c1', 'cl1'))
      .flush({ detail: 'Server error' }, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(fixture.componentInstance.status()).toBe('BUSY');
    expect(select().value).toBe('BUSY');
    expect(el.querySelector('app-error-message')?.textContent?.trim()).not.toBe('');
  });
});
