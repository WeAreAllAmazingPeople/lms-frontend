import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { Profile } from './features/account/profile/profile';
import { Forbidden } from './features/forbidden/forbidden';
import {
  authGuard,
  landingGuard,
  loginRedirectGuard,
  registerRedirectGuard,
  roleGuard,
} from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', canActivate: [loginRedirectGuard], children: [] }, // No login page of our own for now: /login starts the Keycloak login
  { path: 'register', canActivate: [registerRedirectGuard], children: [] }, // Same for registering: /register opens the Keycloak registration page
  { path: 'start', canActivate: [landingGuard], children: [] }, // After login: dashboard (coach) or my classes (student)
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  {
    path: 'profile/edit',
    loadComponent: () =>
      import('./features/account/edit-profile/edit-profile').then((m) => m.EditProfile),
    canActivate: [authGuard],
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
    canActivate: [roleGuard('COACH')],
  },
  {
    path: 'courses',
    loadComponent: () =>
      import('./features/courses/course-list/course-list').then((m) => m.CourseList),
    canActivate: [authGuard],
  },
  {
    path: 'courses/new',
    loadComponent: () =>
      import('./features/courses/create-course/create-course').then((m) => m.CreateCourse),
    canActivate: [roleGuard('COACH')],
  },
  {
    // COU-2: rename a course (coaches only).
    path: 'courses/:courseId/edit',
    loadComponent: () =>
      import('./features/courses/edit-course/edit-course').then((m) => m.EditCourse),
    canActivate: [roleGuard('COACH')],
  },
  {
    // All codelabs of a course; students can open it too (GET /api/courses/{courseId}/codelabs).
    path: 'courses/:courseId/codelabs',
    loadComponent: () =>
      import('./features/codelabs/codelab-overview/codelab-overview').then(
        (m) => m.CodelabOverview,
      ),
    canActivate: [authGuard],
  },
  {
    // CDD-1 / CDD-2: one codelab, opened from the codelab overview of a course, with the
    // discussion of the user's class(es) (GET /api/courses/{courseId}/codelabs/{id}).
    path: 'courses/:courseId/codelabs/:codelabId',
    loadComponent: () =>
      import('./features/codelabs/codelab-detail/codelab-detail').then((m) => m.CodelabDetail),
    canActivate: [authGuard],
  },
  {
    // COU-3: overview of all modules of a course. Keep this after static routes such as
    // 'courses/new': the router takes the first match, and ':courseId' also matches 'new'.
    path: 'courses/:courseId',
    loadComponent: () =>
      import('./features/modules/course-modules/course-modules').then((m) => m.CourseModules),
    canActivate: [authGuard],
  },
  {
    path: 'modules',
    loadComponent: () =>
      import('./features/modules/module-list/module-list').then((m) => m.ModuleList),
    canActivate: [roleGuard('COACH')],
  },
  {
    path: 'modules/new',
    loadComponent: () =>
      import('./features/modules/create-module/create-module').then((m) => m.CreateModule),
    canActivate: [roleGuard('COACH')],
  },
  {
    path: 'sub-modules',
    loadComponent: () =>
      import('./features/submodules/submodule-list/submodule-list').then((s) => s.SubmoduleList),
    canActivate: [roleGuard('COACH')],
  },
  {
    // SUB-1: create a sub-module from the dashboard; the coach picks its module (optional).
    path: 'sub-modules/new',
    loadComponent: () =>
      import('./features/submodules/create-submodule/create-submodule').then(
        (m) => m.CreateSubmodule,
      ),
    canActivate: [roleGuard('COACH')],
  },
  {
    // SUB-3: one sub-module, opened by a coach from the dashboard, the sub-module list or a
    // module page (GET /api/submodules/{id}). Keep this after 'sub-modules/new'.
    path: 'sub-modules/:submoduleId',
    loadComponent: () =>
      import('./features/submodules/submodule-overview/submodule-overview').then(
        (m) => m.SubmoduleOverview,
      ),
    canActivate: [roleGuard('COACH')],
  },
  {
    path: 'modules/:moduleId',
    loadComponent: () =>
      import('./features/modules/module-overview/module-overview').then((m) => m.ModuleOverview),
    canActivate: [roleGuard('COACH')],
  },
  {
    // MOD-2: rename a module from the module library (coaches only).
    path: 'modules/:moduleId/edit',
    loadComponent: () =>
      import('./features/modules/edit-module/edit-module').then((m) => m.EditModule),
    canActivate: [roleGuard('COACH')],
  },
  {
    path: 'modules/:moduleId/sub-modules/new',
    loadComponent: () =>
      import('./features/submodules/create-submodule/create-submodule').then(
        (m) => m.CreateSubmodule,
      ),
    canActivate: [roleGuard('COACH')],
  },
  {
    // MOD-2: rename a module, opened from the course overview (coaches only).
    path: 'courses/:courseId/modules/:moduleId/edit',
    loadComponent: () =>
      import('./features/modules/edit-module/edit-module').then((m) => m.EditModule),
    canActivate: [roleGuard('COACH')],
  },
  {
    // COD-1: create a codelab (coaches only).
    path: 'codelabs/new',
    loadComponent: () =>
      import('./features/codelabs/create-codelab/create-codelab').then((m) => m.CreateCodelab),
    canActivate: [roleGuard('COACH')],
  },
  {
    // All codelabs (coaches only), the "see all" page of the dashboard.
    path: 'codelabs',
    loadComponent: () =>
      import('./features/codelabs/codelab-list/codelab-list').then((m) => m.CodelabList),
    canActivate: [roleGuard('COACH')],
  },
  {
    // CDD-1: one codelab, opened by a coach from the dashboard or the codelab list
    // (GET /api/codelabs/{id}). Keep this after 'codelabs/new'.
    path: 'codelabs/:codelabId',
    loadComponent: () =>
      import('./features/codelabs/codelab-detail/codelab-detail').then((m) => m.CodelabDetail),
    canActivate: [roleGuard('COACH')],
  },
  {
    // COD-2: edit a codelab (coaches only).
    path: 'codelabs/:codelabId/edit',
    loadComponent: () =>
      import('./features/codelabs/edit-codelab/edit-codelab').then((m) => m.EditCodelab),
    canActivate: [roleGuard('COACH')],
  },
  {
    // CDD-1: one codelab, opened by a coach from a sub-module page; links back to it.
    path: 'sub-modules/:submoduleId/codelabs/:codelabId',
    loadComponent: () =>
      import('./features/codelabs/codelab-detail/codelab-detail').then((m) => m.CodelabDetail),
    canActivate: [roleGuard('COACH')],
  },
  // Through a course, students and coaches go course -> module -> sub-module -> codelab.
  // Each page keeps the ids of the pages above it in its route, to link back to them.
  {
    // One module of a course, with its sub-modules (GET /api/courses/{courseId}/modules/{id}).
    path: 'courses/:courseId/modules/:moduleId',
    loadComponent: () =>
      import('./features/modules/module-overview/module-overview').then((m) => m.ModuleOverview),
    canActivate: [authGuard],
  },
  {
    // SUB-3: one sub-module of a module of a course, with its codelabs
    // (GET /api/courses/{courseId}/submodules/{id}).
    path: 'courses/:courseId/modules/:moduleId/sub-modules/:submoduleId',
    loadComponent: () =>
      import('./features/submodules/submodule-overview/submodule-overview').then(
        (m) => m.SubmoduleOverview,
      ),
    canActivate: [authGuard],
  },
  {
    // CDD-1 / CDD-2: one codelab of a course, with the discussion of the user's class(es)
    // (GET /api/courses/{courseId}/codelabs/{id}).
    path: 'courses/:courseId/modules/:moduleId/sub-modules/:submoduleId/codelabs/:codelabId',
    loadComponent: () =>
      import('./features/codelabs/codelab-detail/codelab-detail').then((m) => m.CodelabDetail),
    canActivate: [authGuard],
  },
  {
    // Coaches: the classes they teach. Students: their classes, joining one, and their progress.
    path: 'my-classes',
    loadComponent: () =>
      import('./features/classes/my-classes/my-classes').then((m) => m.MyClasses),
    canActivate: [authGuard],
  },
  {
    path: 'classes/new',
    loadComponent: () =>
      import('./features/classes/create-class/create-class').then((m) => m.CreateClass),
    canActivate: [roleGuard('COACH')],
  },
  {
    // CLA-3: one class with its coaches and students; only its members may open it
    // (GET /api/class-groups/{id}). Keep this after 'classes/new': ':classId' also matches 'new'.
    path: 'classes/:classId',
    loadComponent: () =>
      import('./features/classes/class-overview/class-overview').then((m) => m.ClassOverview),
    canActivate: [authGuard],
  },
  { path: 'forbidden', component: Forbidden },
];
