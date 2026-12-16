import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, Observable } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { CourseService } from '../../../features/courses/course.service';
import { ModuleService } from '../../../features/modules/module.service';
import { SubmoduleService } from '../../../features/submodules/submodule.service';
import { CodelabService } from '../../../features/codelabs/codelab.service';
import { ClassesService } from '../../../features/classes/classes.service';

/** One step of the breadcrumb. The last one (the current page) has no link. */
export interface Crumb {
  label: string;
  link: string | null;
}

export type EntityKind = 'course' | 'module' | 'submodule' | 'codelab' | 'class';

/** An item in the url (course, module, ...) whose name has to be loaded. */
export interface EntityRef {
  kind: EntityKind;
  id: string;
  /** The course in the url above it, if any: students may only read items through their course. */
  courseId: string | null;
}

/** A step of the trail before its name is known: a fixed label or an item to look up. */
export interface TrailStep {
  label?: string;
  ref?: EntityRef;
  link: string;
}

/** Placeholder while a name loads, or when it could not be loaded. */
export const UNKNOWN_NAME = '…';

const COLLECTIONS: Record<string, { label: string; link: string; kind: EntityKind }> = {
  courses: { label: 'Courses', link: '/courses', kind: 'course' },
  modules: { label: 'Modules', link: '/modules', kind: 'module' },
  'sub-modules': { label: 'Submodules', link: '/sub-modules', kind: 'submodule' },
  codelabs: { label: 'Codelabs', link: '/codelabs', kind: 'codelab' },
  classes: { label: 'My Classes', link: '/my-classes', kind: 'class' },
};

const PAGES: Record<string, string> = {
  dashboard: 'Dashboard',
  'my-classes': 'My Classes',
  profile: 'Profile',
  new: 'New',
  edit: 'Edit',
  forbidden: 'Forbidden',
};

/**
 * Turns a url into breadcrumb steps: `/courses/c1/modules/m1` becomes Courses › c1 › m1, where
 * c1 and m1 are items whose names are looked up. Every step links to the page it stands for.
 */
export function parseTrail(url: string): TrailStep[] {
  const segments = url.split(/[?#]/)[0].split('/').filter(Boolean).map(decodeURIComponent);
  const steps: TrailStep[] = [];
  let prefix = '';
  let courseId: string | null = null;

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const collection = COLLECTIONS[segment];
    if (!collection) {
      prefix += '/' + segment;
      steps.push({ label: PAGES[segment] ?? segment, link: prefix });
      continue;
    }

    const next = segments[i + 1];
    prefix += '/' + segment;
    if (i === 0) {
      steps.push({ label: collection.label, link: collection.link });
    } else if (next === undefined) {
      // e.g. /courses/c1/codelabs: all codelabs of a course
      steps.push({ label: collection.label, link: prefix });
    }
    if (next !== undefined && next !== 'new') {
      prefix += '/' + next;
      steps.push({ ref: { kind: collection.kind, id: next, courseId }, link: prefix });
      if (collection.kind === 'course') courseId = next;
      i++;
    }
  }
  return steps;
}

const refKey = ({ kind, id, courseId }: EntityRef) => `${kind}:${courseId ?? ''}:${id}`;

/**
 * The breadcrumb of the current page, shown in the header instead of the raw url. Names of
 * courses, modules, ... are loaded once and kept, so going back up the tree costs no requests.
 */
@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly courses = inject(CourseService);
  private readonly modules = inject(ModuleService);
  private readonly submodules = inject(SubmoduleService);
  private readonly codelabs = inject(CodelabService);
  private readonly classes = inject(ClassesService);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  private readonly names = signal<ReadonlyMap<string, string>>(new Map());
  private readonly requested = new Set<string>();
  private previousUrl = '';

  private readonly trail = computed(() => parseTrail(this.url()));

  readonly crumbs = computed<Crumb[]>(() => {
    const names = this.names();
    const steps = this.trail();
    return steps.map((step, index) => ({
      label: step.ref
        ? (names.get(refKey(step.ref)) ?? UNKNOWN_NAME)
        : this.labelFor(step.label ?? ''),
      link: index === steps.length - 1 ? null : step.link,
    }));
  });

  constructor() {
    effect(() => {
      const url = this.url();
      // A name may have changed on a create or edit page: load the names again.
      if (/\/(edit|new)(\/|$)/.test(this.previousUrl)) {
        this.requested.clear();
        this.names.set(new Map());
      }
      this.previousUrl = url;
      for (const step of this.trail()) {
        if (step.ref) this.load(step.ref);
      }
    });
  }

  private labelFor(label: string): string {
    return label === 'My Classes' && !this.auth.isCoach() ? 'My Class(es)' : label;
  }

  private load(ref: EntityRef): void {
    const key = refKey(ref);
    if (this.requested.has(key)) return;
    this.requested.add(key);
    this.nameOf(ref).subscribe({
      next: (name) => this.names.update((names) => new Map(names).set(key, name)),
      error: () => this.requested.delete(key),
    });
  }

  private nameOf({ kind, id, courseId }: EntityRef): Observable<string> {
    const name = map((item: { name: string }) => item.name);
    switch (kind) {
      case 'course':
        return this.courses.getCourse(id).pipe(name);
      case 'module':
        return (
          courseId ? this.modules.getModuleForCourse(courseId, id) : this.modules.getModule(id)
        ).pipe(name);
      case 'submodule':
        return (
          courseId
            ? this.submodules.getSubmoduleForCourse(courseId, id)
            : this.submodules.getSubmodule(id)
        ).pipe(name);
      case 'codelab':
        return (
          courseId ? this.codelabs.getCodelabForCourse(courseId, id) : this.codelabs.getCodelab(id)
        ).pipe(name);
      case 'class':
        return this.classes.getClassOverview(id).pipe(name);
    }
  }
}
