export interface CreateClassRequest {
  name: string;
}

export interface ClassGroup {
  id: string;
  name: string;
}

export interface Enrollment {
  id: string;
  classGroup: ClassGroup;
}
