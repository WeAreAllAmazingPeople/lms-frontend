import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProgressBar } from './progress-bar';

describe('ProgressBar', () => {
  let fixture: ComponentFixture<ProgressBar>;
  let el: HTMLElement;

  const bar = () => el.querySelector('[role="progressbar"]') as HTMLElement;
  const fill = () => el.querySelector('.progress-bar-lms__fill') as HTMLElement;
  const text = () => el.querySelector('.progress-bar-lms__text')?.textContent?.trim();

  const render = async (done: number, total: number) => {
    TestBed.configureTestingModule({ imports: [ProgressBar] });
    fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('done', done);
    fixture.componentRef.setInput('total', total);
    fixture.componentRef.setInput('label', 'Progress of Java Fundamentals');
    el = fixture.nativeElement;
    await fixture.whenStable();
  };

  it('shows the percentage done, rounded down', async () => {
    await render(2, 3);

    expect(text()).toBe('66% completed');
    expect(fill().style.width).toBe('66%');
    expect(bar().getAttribute('aria-valuenow')).toBe('66');
    expect(bar().getAttribute('aria-label')).toBe('Progress of Java Fundamentals');
    expect(bar().classList).not.toContain('progress-bar-lms--complete');
  });

  it('is complete when everything is done', async () => {
    await render(3, 3);

    expect(text()).toBe('100% completed');
    expect(bar().classList).toContain('progress-bar-lms--complete');
  });

  it('says there is nothing to complete when there are no codelabs', async () => {
    await render(0, 0);

    expect(text()).toBe('No codelabs yet');
    expect(fill().style.width).toBe('0%');
    expect(bar().classList).not.toContain('progress-bar-lms--complete');
  });
});
