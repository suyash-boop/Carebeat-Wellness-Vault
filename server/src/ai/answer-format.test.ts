import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatAnswer } from './answer-format.js';

describe('formatAnswer', () => {
  it('puts run-together labelled items on their own lines', () => {
    const answer =
      'Here is a simple routine. Morning: Take your Aspirin. Afternoon: A short walk. Night: Take your Atorvastatin.';
    assert.equal(
      formatAnswer(answer),
      'Here is a simple routine.\nMorning: Take your Aspirin.\nAfternoon: A short walk.\nNight: Take your Atorvastatin.',
    );
  });

  it('handles Hindi labels and the danda', () => {
    const answer = 'यह रहा आपका प्लान। सुबह: एस्पिरिन लें। रात: अटोर्वास्टेटिन लें।';
    assert.equal(
      formatAnswer(answer),
      'यह रहा आपका प्लान।\nसुबह: एस्पिरिन लें।\nरात: अटोर्वास्टेटिन लें।',
    );
  });

  it('trims stray spaces around existing line breaks', () => {
    assert.equal(
      formatAnswer('Intro. \n Morning: one. \n Night: two.'),
      'Intro.\nMorning: one.\nNight: two.',
    );
  });

  it('leaves ordinary prose with a single colon alone', () => {
    const answer = 'Salt raises blood pressure. Remember this: less salt helps your heart.';
    assert.equal(formatAnswer(answer), answer);
  });
});
