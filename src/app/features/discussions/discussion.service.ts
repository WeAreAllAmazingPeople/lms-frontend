import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Post, PostContentRequest, PostReply } from './discussion.model';

export const postsUrl = (classGroupId: string, codelabId: string) =>
  `/api/class-groups/${encodeURIComponent(classGroupId)}/codelabs/${encodeURIComponent(codelabId)}/posts`;

export const repliesUrl = (postId: string) => `/api/posts/${encodeURIComponent(postId)}/replies`;

@Injectable({ providedIn: 'root' })
export class DiscussionService {
  /** Angular's HTTP-client; vergelijk met `@Autowired RestTemplate`. */
  private readonly http = inject(HttpClient);

  getPosts(classGroupId: string, codelabId: string): Observable<Post[]> {
    return this.http.get<Post[]>(postsUrl(classGroupId, codelabId));
  }

  createPost(
    classGroupId: string,
    codelabId: string,
    request: PostContentRequest,
  ): Observable<Post> {
    return this.http.post<Post>(postsUrl(classGroupId, codelabId), request);
  }

  createReply(postId: string, request: PostContentRequest): Observable<PostReply> {
    return this.http.post<PostReply>(repliesUrl(postId), request);
  }
}
