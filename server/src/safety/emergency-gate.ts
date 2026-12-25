/**
 * Deterministic emergency-symptom check.
 *
 * Runs BEFORE any LLM call. If it matches, the assistant is bypassed entirely
 * and the app shows the SOS flow. Covers English, Hindi (Devanagari) and
 * romanised Hindi ("Hinglish").
 *
 * This is a prototype safeguard, not medical triage. It deliberately prefers
 * false positives (an unnecessary SOS screen) over false negatives. Keep in
 * sync with app/src/features/assistant/emergency-gate.ts.
 */

export type EmergencyCategory = 'chest_pain' | 'breathing' | 'fainting';

export type EmergencyCheck =
  { emergency: true; category: EmergencyCategory } | { emergency: false };

/**
 * Lower-cases and strips punctuation, and folds common Devanagari spelling
 * variants: nukta (ड़ → ड, फ़ → फ) and chandrabindu → anusvara (साँस → सांस).
 */
export function normalizeForMatching(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/़/g, '') // nukta
    .replace(/ँ/g, 'ं') // chandrabindu → anusvara
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Patterns run against normalised text, so they use the folded spellings.
const PATTERNS: Record<EmergencyCategory, RegExp[]> = {
  chest_pain: [
    // English
    /\b(chest|heart)\s+(pain|pains|ache|pressure|tightness|tight|hurts?|hurting|heavy|heaviness|squeezing)\b/,
    /\bpain\s+in\s+(my\s+)?(chest|heart)\b/,
    /\b(having|getting)\s+a\s+heart\s+attack\b/,
    // Hindi
    /(सीने|सीना|छाती)\s*(में|मे)?\s*(बहुत\s*|तेज\s*)?(दर्द|जकडन|भारीपन|दबाव)/,
    /दिल\s*(में|मे)\s*(बहुत\s*|तेज\s*)?दर्द/,
    /दिल\s*का\s*दौरा\s*(पड|आ)\s*रहा/,
    // Hinglish
    /\b(seene|seena|sine|chhati|chati|chhaati)\s+(me|mein|main|mai|mei)?\s*(bahut\s+|tez\s+)?(dard|jakdan|jakadan|bharipan|dabav|dabaav)\b/,
  ],
  breathing: [
    // English
    /\b(can\s*not|can\s*t|cannot|unable\s+to|struggling\s+to|hard\s+to)\s+breathe?\b/,
    /\b(trouble|difficulty|difficult|problem)\s+breathing\b/,
    /\bshort(ness)?\s+of\s+breath\b/,
    /\b(breathless|gasping|choking)\b/,
    // Hindi
    /सांस\s*(लेने\s*)?(में|मे)\s*(बहुत\s*)?(तकलीफ|दिक्कत|परेशानी|मुश्किल)/,
    /सांस\s*(नहीं|नही)\s*(आ|ले)/,
    /सांस\s*फूल/,
    // Hinglish
    /\b(saans|sans|saas|swas)\s+(lene\s+)?(me|mein|main|mai)\s+(bahut\s+)?(takleef|taklif|takleef|dikkat|pareshani|mushkil)\b/,
    /\b(saans|sans|saas)\s+(nahi|nahin|nhi)\s+(aa|aa\s+rahi|le)\b/,
    /\b(saans|sans|saas)\s+phool/,
  ],
  fainting: [
    // English
    /\b(faint|fainted|fainting|passed\s+out|passing\s+out|blacked\s+out|collapsed?|unconscious)\b/,
    // Hindi
    /बेहोश/,
    // Hinglish
    /\bbehosh/,
  ],
};

export function checkForEmergency(text: string): EmergencyCheck {
  const normalized = normalizeForMatching(text);
  for (const [category, patterns] of Object.entries(PATTERNS) as [EmergencyCategory, RegExp[]][]) {
    if (patterns.some((pattern) => pattern.test(normalized))) {
      return { emergency: true, category };
    }
  }
  return { emergency: false };
}
