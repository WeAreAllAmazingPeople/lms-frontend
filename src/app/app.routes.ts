import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { Profile } from './features/account/profile/profile';
import { Forbidden } from './features/forbidden/forbidden';
import {
  authGuard,
  loginRedirectGuard,
  registerRedirectGuard,
  roleGuard,
} from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', canActivate: [loginRedirectGuard], children: [] }, // No login page of our own for now: /login starts the Keycloak login
  { path: 'register', canActivate: [registerRedirectGuard], children: [] }, // Same for registering: /register opens the Keycloak registration page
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
    path: 'courses/:courseId/codelabs',
    loadComponent: () =>
      import('./features/codelabs/codelab-overview/codelab-overview').then(
        (m) => m.CodelabOverview,
      ),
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
    // SUB-1: create a sub-module from the dashboard; the coach picks its module (optional).
    path: 'sub-modules/new',
    loadComponent: () =>
      import('./features/submodules/create-submodule/create-submodule').then((m) => m.CreateSubmodule),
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
      import('./features/submodules/create-submodule/create-submodule').then((m) => m.CreateSubmodule),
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
    path: 'classes/new',
    loadComponent: () =>
      import('./features/classes/create-class/create-class').then((m) => m.CreateClass),
    canActivate: [roleGuard('COACH')],
  },
  { path: 'forbidden', component: Forbidden },
];
