import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { DiscussionService } from '../discussion.service';
import { Post, PostContentRequest, PostReply } from '../discussion.model';
import { PostEntry } from '../post-entry/post-entry';
import { PostForm } from '../post-form/post-form';
import { CourseService } from '../../courses/course.service';
import { CodelabService } from '../../codelabs/codelab.service';
import { ClassGroup } from '../../classes/classes.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { LOADING, LoadState, toLoadState } from '../../../shared/data/load-state';

/**
 * CDD-2: the discussion of a codelab. A discussion belongs to one class, so the user first gets
 * the classes they can pick from, then the posts of the class they picked (the first one at first).
 *
 * Which classes depends on how the codelab was opened:
 *  - through a course (`courseId` given):  the classes of that course
 *      -> GET /api/courses/{courseId}/class-groups   (coach: all of them, student: only their own)
 *  - from the coach's library (no course): every class whose course contains this codelab
 *      -> GET /api/codelabs/{codelabId}/class-groups  (coaches only)
 * With more than one class, the HTML shows a dropdown to switch between their discussions.
 */
@Component({
  selector: 'app-codelab-discussion',
  imports: [ErrorMessage, PostEntry, PostForm],
  templateUrl: './codelab-discussion.html',
  styleUrl: './codelab-discussion.scss',
})
export class CodelabDiscussion implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly codelabService = inject(CodelabService);
  private readonly discussionService = inject(DiscussionService);
  private readonly destroyRef = inject(DestroyRef);

  /** Only given when the codelab was opened through a course; see the comment of the class. */
  readonly courseId = input<string>();
  readonly codelabId = input.required<string>();

  protected readonly classes = signal<LoadState<ClassGroup[]>>(LOADING);
  protected readonly selectedClassId = signal<string | null>(null);
  protected readonly selectedClass = computed(() =>
    this.classes().data?.find((c) => c.id === this.selectedClassId()),
  );
  protected readonly posts = signal<LoadState<Post[]>>(LOADING);
  protected readonly replyingTo = signal<string | null>(null);

  private postsRequest?: Subscription;

  ngOnInit(): void {
    this.loadClasses()
      .pipe(toLoadState, takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        this.classes.set(state);
        if (state.data?.length) {
          this.selectClass(state.data[0].id);
        }
      });
  }

  /** The classes the user can pick from: those of the course, or all that follow the codelab. */
  private loadClasses(): Observable<ClassGroup[]> {
    const courseId = this.courseId();
    return courseId
      ? this.courseService.getClassesForCourse(courseId)
      : this.codelabService.getClassesForCodelab(this.codelabId());
  }

  selectClass(classGroupId: string): void {
    this.selectedClassId.set(classGroupId);
    this.replyingTo.set(null);
    this.postsRequest?.unsubscribe();
    this.postsRequest = this.discussionService
      .getPosts(classGroupId, this.codelabId())
      .pipe(toLoadState, takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => this.posts.set(state));
  }

  protected readonly sendPost = (request: PostContentRequest): Observable<Post> => {
    return this.discussionService.createPost(this.selectedClassId()!, this.codelabId(), request);
  };

  protected readonly sendReply = (request: PostContentRequest): Observable<PostReply> => {
    return this.discussionService.createReply(this.replyingTo()!, request);
  };

  protected addPost(post: Post): void {
    this.updatePosts((posts) => [...posts, post]);
  }

  protected addReply(postId: string, reply: PostReply): void {
    this.updatePosts((posts) =>
      posts.map((post) =>
        post.id === postId ? { ...post, replies: [...post.replies, reply] } : post,
      ),
    );
    this.replyingTo.set(null);
  }

  private updatePosts(change: (posts: Post[]) => Post[]): void {
    this.posts.update((state) => ({ ...state, data: change(state.data ?? []) }));
  }
}
