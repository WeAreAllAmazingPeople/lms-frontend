export interface CreateClassRequest {
  name: string;
  courseId?: string | null;
}

export interface ClassGroup {
  id: string;
  name: string;
}

export interface Enrollment {
  id: string;
  classGroup: ClassGroup;
}
