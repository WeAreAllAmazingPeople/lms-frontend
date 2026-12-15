export interface Submodule {
  id: string;
  name: string;
}

export interface CreateSubmoduleRequest {
  name: string;
  moduleId?: string | null;
}
