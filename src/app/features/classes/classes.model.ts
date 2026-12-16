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

/** A coach or student as shown in the class overview (ClassMemberDto). */
export interface ClassMember {
  id: string;
  displayName: string;
  email: string;
}

/** GET /api/class-groups/{id}: a class with its members (ClassGroupOverviewDto). */
export interface ClassGroupOverview {
  id: string;
  name: string;
  coaches: ClassMember[];
  students: ClassMember[];
}
