
export type Mood =
  | 'HAPPY'
  | 'NEUTRAL'
  | 'CONFUSED'
  | 'FRUSTRATED'
  | 'STUCK'
  | 'SURPRISED'
  | 'SAD'
  | 'CELEBRATING';

export interface Author {
  id: string;
  displayName: string;
  role: 'STUDENT' | 'COACH' | 'ADMIN';
}

export interface PostReply {
  id: string;
  author: Author;
  content: string;
  mood: Mood | null;
  createdAt: string;
}

export interface Post extends PostReply {
  replies: PostReply[];
}

export interface PostContentRequest {
  content: string;
  mood: Mood | null;
}

export const POST_CONTENT_MAX_LENGTH = 1000;
