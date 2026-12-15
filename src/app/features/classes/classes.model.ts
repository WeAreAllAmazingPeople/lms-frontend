export interface CreateClassRequest {
  name: string;
  courseId?: string | null;
}

export interface ClassGroup {
  id: string;
  name: string;
  /** The course of the class; null when no course is linked yet. */
  courseId: string | null;
}

export interface Enrollment {
  id: string;
  classGroup: ClassGroup;
}
