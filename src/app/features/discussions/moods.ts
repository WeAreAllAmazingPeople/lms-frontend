import { Mood } from './discussion.model';

export interface MoodOption {
  value: Mood;
  emoji: string;
  label: string;
}

export const MOODS: readonly MoodOption[] = [
  { value: 'HAPPY', emoji: '😀', label: 'Happy' },
  { value: 'NEUTRAL', emoji: '😐', label: 'Neutral' },
  { value: 'CONFUSED', emoji: '😕', label: 'Confused' },
  { value: 'FRUSTRATED', emoji: '😤', label: 'Frustrated' },
  { value: 'STUCK', emoji: '🧱', label: 'Stuck' },
  { value: 'SURPRISED', emoji: '😮', label: 'Surprised' },
  { value: 'SAD', emoji: '😢', label: 'Sad' },
  { value: 'CELEBRATING', emoji: '🎉', label: 'Celebrating' },
];

export const moodOption = (mood: Mood | null | undefined): MoodOption | undefined => {
  return MOODS.find((m) => m.value === mood);
};
