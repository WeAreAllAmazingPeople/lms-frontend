import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { PostReply } from '../discussion.model';
import { moodOption } from '../moods';

@Component({
  selector: 'app-post-entry',
  imports: [DatePipe],
  templateUrl: './post-entry.html',
  styleUrl: './post-entry.scss',
})
export class PostEntry {
  readonly entry = input.required<PostReply>();

  protected readonly mood = computed(() => moodOption(this.entry().mood));

  protected readonly isCoach = computed(() => this.entry().author.role === 'COACH');
}
