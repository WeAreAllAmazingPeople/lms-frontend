import { MOODS, moodOption } from './moods';

/*
 * Het eenvoudigste soort test: een gewone functie, geen Angular, geen HTTP.
 * `describe` groepeert tests (zoals een testklasse in JUnit), `it` is één test (zoals @Test),
 * `expect(x).toBe(y)` is `assertEquals(y, x)`.
 */
describe('moodOption', () => {
  it('finds the emoji and label of a mood', () => {
    expect(moodOption('STUCK')).toEqual({ value: 'STUCK', emoji: '🧱', label: 'Stuck' });
  });

  it('gives nothing when there is no mood: it is optional', () => {
    expect(moodOption(null)).toBeUndefined();
    expect(moodOption(undefined)).toBeUndefined();
  });

  it('has every backend mood exactly once', () => {
    expect(MOODS.map((m) => m.value)).toEqual([
      'HAPPY',
      'NEUTRAL',
      'CONFUSED',
      'FRUSTRATED',
      'STUCK',
      'SURPRISED',
      'SAD',
      'CELEBRATING',
    ]);
  });
});
