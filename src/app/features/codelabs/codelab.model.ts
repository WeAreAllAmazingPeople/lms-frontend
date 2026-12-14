export interface Codelab {
  id: string;
  name: string;
  description: string;
  url: string | null;
}

export interface CreateCodelabRequest {
  name: string;
  description: string;
  url?: string | null;
  submoduleId?: string | null;
}
