/** The status a student gives a codelab (PRO-1). Same names as the backend enum `ProgressStatus`. */
export type ProgressStatus =
  | 'NOT_STARTED'
  | 'BUSY'
  | 'FEEDBACK_NEEDED'
  | 'STUCK'
  | 'TESTING'
  | 'REFACTORING'
  | 'DONE';

/** Every status with its label, in the order of the story: used for the status dropdown. */
export const PROGRESS_STATUSES: readonly { value: ProgressStatus; label: string }[] = [
  { value: 'NOT_STARTED', label: 'Not started' },
  { value: 'BUSY', label: 'Busy' },
  { value: 'FEEDBACK_NEEDED', label: 'Feedback needed' },
  { value: 'STUCK', label: 'Stuck' },
  { value: 'TESTING', label: 'Testing' },
  { value: 'REFACTORING', label: 'Refactoring' },
  { value: 'DONE', label: 'Done' },
];

/** The label of a status as the student sees it, e.g. 'Feedback needed'. */
export const statusLabel = (status: ProgressStatus): string =>
  PROGRESS_STATUSES.find((option) => option.value === status)?.label ?? status;

/** Body of PUT /api/courses/{courseId}/codelabs/{codelabId}/progress. */
export interface UpdateProgressRequest {
  status: ProgressStatus;
}

/** Answer of that PUT: the saved status. */
export interface CodelabProgress {
  codelabId: string;
  status: ProgressStatus;
  updatedAt: string;
}

/**
 * How many distinct codelabs of a level are done. Counts, not a percentage: the UI rounds,
 * and `total` 0 means "no codelabs yet" rather than "nothing done".
 */
export interface ProgressCount {
  done: number;
  total: number;
}

export interface CodelabStatus {
  codelabId: string;
  status: ProgressStatus;
}

export interface SubmoduleProgress extends ProgressCount {
  submoduleId: string;
  codelabs: CodelabStatus[];
}

export interface ModuleProgress extends ProgressCount {
  moduleId: string;
  submodules: SubmoduleProgress[];
}

/** Answer of GET /api/courses/{courseId}/progress/me: the student's progress on every level. */
export interface CourseProgress extends ProgressCount {
  modules: ModuleProgress[];
}

/**
 * The status of a codelab in a course progress. A codelab can be in several submodules; it has the
 * same status in each. NOT_STARTED when the codelab is not part of the progress.
 */
export const statusOf = (progress: CourseProgress, codelabId: string): ProgressStatus =>
  progress.modules
    .flatMap((module) => module.submodules)
    .flatMap((submodule) => submodule.codelabs)
    .find((codelab) => codelab.codelabId === codelabId)?.status ?? 'NOT_STARTED';

/** The count of a level that is not in the progress (yet): nothing to complete. */
export const NO_PROGRESS: ProgressCount = { done: 0, total: 0 };

/** The count of one module of the course. */
export const moduleProgressOf = (progress: CourseProgress, moduleId: string): ProgressCount =>
  progress.modules.find((module) => module.moduleId === moduleId) ?? NO_PROGRESS;

/** The count of one submodule of a module of the course. */
export const submoduleProgressOf = (
  progress: CourseProgress,
  moduleId: string,
  submoduleId: string,
): ProgressCount =>
  progress.modules
    .find((module) => module.moduleId === moduleId)
    ?.submodules.find((submodule) => submodule.submoduleId === submoduleId) ?? NO_PROGRESS;
