import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Post, PostContentRequest, PostReply } from './discussion.model';

export const postsUrl = (classGroupId: string, codelabId: string) =>
  `/api/class-groups/${encodeURIComponent(classGroupId)}/codelabs/${encodeURIComponent(codelabId)}/posts`;

/** De URL om op één post te antwoorden. De backend haalt klas en codelab zelf uit de post. */
export const repliesUrl = (postId: string) => `/api/posts/${encodeURIComponent(postId)}/replies`;

/*
 * `@Injectable({ providedIn: 'root' })` = Angular maakt hier één instantie van (een singleton,
 * zoals een Spring @Service bean). Componenten krijgen die met `inject(DiscussionService)`.
 */
@Injectable({ providedIn: 'root' })
export class DiscussionService {
  /** Angular's HTTP-client; vergelijk met `@Autowired RestTemplate`. */
  private readonly http = inject(HttpClient);

  /*
   * Belangrijk om te snappen: `this.http.get(...)` stuurt NOG NIETS naar de server.
   * Het geeft een `Observable` terug: een "recept" voor een call. Pas als iemand `.subscribe(...)`
   * doet, gaat de request echt weg. Dat subscriben gebeurt in de component, niet hier.
   * `Observable<Post[]>` betekent: "als het antwoord binnenkomt, is het een lijst Posts".
   */

  /**
   * TODO CDD-2: haal alle posts (met hun replies, oudste eerst) op.
   *   -> GET naar postsUrl(classGroupId, codelabId)
   * Hint: kijk naar `CodelabService.getCodelab` voor het patroon: `return this.http.get<Type>(url);`
   */
  getPosts(classGroupId: string, codelabId: string): Observable<Post[]> {
    return this.http.get<Post[]>(postsUrl(classGroupId, codelabId));
  }

  /**
   * TODO CDD-2: maak een nieuwe post aan.
   *   -> POST naar postsUrl(classGroupId, codelabId) met `request` als body
   *   <- de backend geeft de aangemaakte post terug (met id, auteur, datum en een lege replies-lijst)
   * Hint: `this.http.post<Type>(url, body)`. Angular zet het object zelf om naar JSON.
   */
  createPost(
    classGroupId: string,
    codelabId: string,
    request: PostContentRequest,
  ): Observable<Post> {
    return this.http.post<Post>(postsUrl(classGroupId, codelabId), request);
  }

  /**
   * TODO CDD-2: antwoord op een post. Je antwoordt altijd op een post, nooit op een reply.
   *   -> POST naar repliesUrl(postId) met `request` als body
   *   <- de backend geeft de aangemaakte reply terug
   */
  createReply(postId: string, request: PostContentRequest): Observable<PostReply> {
    return this.http.post<PostReply>(repliesUrl(postId), request);
  }
}
