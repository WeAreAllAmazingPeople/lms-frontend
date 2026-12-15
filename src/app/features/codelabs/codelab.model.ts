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

/** Body of PUT /api/codelabs/{id}: the full new state of the codelab's own fields. */
export interface UpdateCodelabRequest {
  name: string;
  description: string;
  url: string | null;
}
