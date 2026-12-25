import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkForEmergency, type EmergencyCategory } from './emergency-gate.js';

const SHOULD_TRIGGER: [string, EmergencyCategory][] = [
  ['I have sudden chest pain', 'chest_pain'],
  ['मुझे सीने में दर्द है', 'chest_pain'],
  ['छाती में बहुत दर्द', 'chest_pain'],
  ['सांस लेने में तकलीफ', 'breathing'],
  // English variants
  ['My chest feels tight and heavy, chest pressure', 'chest_pain'],
  ['there is a pain in my chest', 'chest_pain'],
  ["I think I'm having a heart attack", 'chest_pain'],
  ["I can't breathe properly", 'breathing'],
  ['having trouble breathing since morning', 'breathing'],
  ['shortness of breath', 'breathing'],
  ['my father collapsed', 'fainting'],
  ['I fainted in the bathroom', 'fainting'],
  // Hindi spelling variants (nukta / chandrabindu)
  ['साँस लेने में तकलीफ़ हो रही है', 'breathing'],
  ['सीने में जकड़न है', 'chest_pain'],
  ['सांस नहीं आ रही', 'breathing'],
  ['मैं बेहोश हो गया था', 'fainting'],
  ['दिल का दौरा पड़ रहा है', 'chest_pain'],
  // Hinglish
  ['seene mein dard ho raha hai', 'chest_pain'],
  ['chhati me bahut dard', 'chest_pain'],
  ['saans lene mein takleef', 'breathing'],
  ['saans nahi aa rahi', 'breathing'],
  ['papa behosh ho gaye', 'fainting'],
  // Punctuation and case
  ['CHEST PAIN!!!', 'chest_pain'],
];

const SHOULD_NOT_TRIGGER = [
  'Why do I take aspirin?',
  'I had a heart attack in March. Can I eat samosa?',
  'मेरी दवा रात को कब लेनी है?',
  'Remind me about my 8 PM medicine',
  'Can I go for a walk today?',
  'What does my ECG show?',
  'mujhe namak kam khana hai',
];

describe('emergency gate', () => {
  for (const [text, category] of SHOULD_TRIGGER) {
    it(`flags "${text}" as ${category}`, () => {
      assert.deepEqual(checkForEmergency(text), { emergency: true, category });
    });
  }

  for (const text of SHOULD_NOT_TRIGGER) {
    it(`does not flag "${text}"`, () => {
      assert.deepEqual(checkForEmergency(text), { emergency: false });
    });
  }
});
