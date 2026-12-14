import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CourseService } from '../courses/course.service';
import { ModuleService } from '../modules/module.service';
import { loadSignal } from '../../shared/data/load-state';
import { OverviewRow } from '../../shared/components/overview-row/overview-row';
import { SubmoduleService } from '../submodules/submodule.service';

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
  // Codelabs do not exist in the frontend yet: their buttons are disabled.
  protected readonly createActions: CreateAction[] = [
    { label: 'Create class', icon: 'bi-people', link: '/classes/new' },
    { label: 'Create course', icon: 'bi-journal-code', link: '/courses/new' },
    { label: 'Create module', icon: 'bi-collection', link: '/modules/new' },
    { label: 'Create submodule', icon: 'bi-folder2-open', link: '/sub-modules/new' },
    { label: 'Create codelab', icon: 'bi-code-square', link: null },
  ];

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
      .pipe(map((modules) => modules.map((m) => ({ ...m, link: ['/modules', m.id] }))))
  );

  protected readonly submodules = loadSignal(
    inject(SubmoduleService)
      .getSubmodules()
      .pipe(map((submodules) => submodules.map((s) => ({...s, link: ['/sub-modules', s.id]}))))
  );
}
