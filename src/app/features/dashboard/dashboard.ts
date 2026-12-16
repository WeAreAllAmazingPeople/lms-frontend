import { Component, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { map } from 'rxjs';
import { CourseService } from '../courses/course.service';
import { ModuleService } from '../modules/module.service';
import { loadSignal } from '../../shared/data/load-state';
import { OverviewRow } from '../../shared/components/overview-row/overview-row';
import { SubmoduleService } from '../submodules/submodule.service';
import { CodelabService } from '../codelabs/codelab.service';
import { ClassesService } from '../classes/classes.service';

/** A "Create ..." button at the top of the dashboard. Without `link` it is not available yet. */
interface CreateAction {
  label: string;
  icon: string;
  link: string | null;
}

/**
 * Main page of a coach (coaches only): buttons to create content, and a row per kind of item
 * (classes, courses, modules, submodules, codelabs) that opens the page with all of them.
 */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, OverviewRow],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly createActions: CreateAction[] = [
    { label: 'Create class', icon: 'bi-people', link: '/classes/new' },
    { label: 'Create course', icon: 'bi-journal-code', link: '/courses/new' },
    { label: 'Create module', icon: 'bi-collection', link: '/modules/new' },
    { label: 'Create submodule', icon: 'bi-folder2-open', link: '/sub-modules/new' },
    { label: 'Create codelab', icon: 'bi-code-square', link: '/codelabs/new' },
  ];

  /** Set by a create page when it comes back here, e.g. `Codelab "Arrays" created.` */
  protected readonly successMessage = signal<string | null>(
    inject(Router).currentNavigation()?.extras.state?.['success'] ?? null,
  );

  /** The classes this coach teaches. */
  protected readonly classes = loadSignal(
    inject(ClassesService)
      .getMyClasses()
      .pipe(map((classes) => classes.map((c) => ({ ...c, link: ['/classes', c.id] })))),
  );

  // TODO: show the most recent courses once the backend returns a creation date;
  // for now the backend sorts them by name.
  protected readonly courses = loadSignal(
    inject(CourseService)
      .getCourses()
      .pipe(map((courses) => courses.map((c) => ({ ...c, link: ['/courses', c.id] })))),
  );

  protected readonly modules = loadSignal(
    inject(ModuleService)
      .getModules()
      .pipe(map((modules) => modules.map((m) => ({ ...m, link: ['/modules', m.id] })))),
  );

  protected readonly submodules = loadSignal(
    inject(SubmoduleService)
      .getSubmodules()
      .pipe(map((submodules) => submodules.map((s) => ({ ...s, link: ['/sub-modules', s.id] })))),
  );

  protected readonly codelabs = loadSignal(
    inject(CodelabService)
      .getCodelabs()
      .pipe(map((codelabs) => codelabs.map((c) => ({ ...c, link: ['/codelabs', c.id] })))),
  );
}
