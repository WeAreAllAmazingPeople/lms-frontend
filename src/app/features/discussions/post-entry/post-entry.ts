import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { PostReply } from '../discussion.model';
import { moodOption } from '../moods';

/**
 * CDD-2: toont één post OF één reply (auteur, coach-badge, mood, tijd en tekst).
 * Een "dom" component: het krijgt data binnen en toont die, het doet zelf geen HTTP-calls.
 *
 * Gebruik in HTML:  <app-post-entry [entry]="post" />
 * Werkt voor een Post én een PostReply, omdat Post alle velden van PostReply heeft (extends).
 */
@Component({
  selector: 'app-post-entry',
  imports: [DatePipe], // nodig voor `| date` in de HTML
  templateUrl: './post-entry.html',
  styleUrl: './post-entry.scss',
})
export class PostEntry {
  /**
   * `input.required<T>()` = een parameter die de parent MOET meegeven (zoals een constructor-
   * argument). Het is een "signal": je leest de waarde door het als functie op te roepen:
   * `this.entry()` geeft de PostReply. (Ook in de HTML: `entry().content`.)
   */
  readonly entry = input.required<PostReply>();

  /*
   * `computed(() => ...)` = een waarde die automatisch herberekend wordt als een signal waar ze
   * van afhangt verandert. Zie het als een getter die Angular voor jou cachet.
   */

  /**
   * TODO CDD-2: de emoji + label van de mood van deze entry (of undefined als er geen mood is).
   * Hint: gebruik `moodOption(...)` uit moods.ts met `this.entry().mood`.
   */
  protected readonly mood = computed(() => moodOption(null)); // <- `null` vervangen

  /**
   * TODO CDD-2: true als de auteur een coach is, zodat de HTML een "coach"-badge toont.
   * Hint: `this.entry().author.role` vergelijken met 'COACH'.
   */
  protected readonly isCoach = computed(() => false); // <- `false` vervangen
}
