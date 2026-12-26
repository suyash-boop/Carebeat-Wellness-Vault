/**
 * On-device copy of the server's deterministic emergency check
 * (server/src/safety/emergency-gate.ts — tested there; keep in sync).
 *
 * Runs before any network request so chest pain, breathing trouble or
 * fainting open the SOS screen instantly, even offline. Prototype safeguard,
 * not medical triage: it prefers false positives over false negatives.
 */

export type EmergencyCategory = 'chest_pain' | 'breathing' | 'fainting';

function normalizeForMatching(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/़/g, '') // nukta
    .replace(/ँ/g, 'ं') // chandrabindu → anusvara
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PATTERNS: Record<EmergencyCategory, RegExp[]> = {
  chest_pain: [
    /\b(chest|heart)\s+(pain|pains|ache|pressure|tightness|tight|hurts?|hurting|heavy|heaviness|squeezing)\b/,
    /\bpain\s+in\s+(my\s+)?(chest|heart)\b/,
    /\b(having|getting)\s+a\s+heart\s+attack\b/,
    /(सीने|सीना|छाती)\s*(में|मे)?\s*(बहुत\s*|तेज\s*)?(दर्द|जकडन|भारीपन|दबाव)/,
    /दिल\s*(में|मे)\s*(बहुत\s*|तेज\s*)?दर्द/,
    /दिल\s*का\s*दौरा\s*(पड|आ)\s*रहा/,
    /\b(seene|seena|sine|chhati|chati|chhaati)\s+(me|mein|main|mai|mei)?\s*(bahut\s+|tez\s+)?(dard|jakdan|jakadan|bharipan|dabav|dabaav)\b/,
  ],
  breathing: [
    /\b(can\s*not|can\s*t|cannot|unable\s+to|struggling\s+to|hard\s+to)\s+breathe?\b/,
    /\b(trouble|difficulty|difficult|problem)\s+breathing\b/,
    /\bshort(ness)?\s+of\s+breath\b/,
    /\b(breathless|gasping|choking)\b/,
    /सांस\s*(लेने\s*)?(में|मे)\s*(बहुत\s*)?(तकलीफ|दिक्कत|परेशानी|मुश्किल)/,
    /सांस\s*(नहीं|नही)\s*(आ|ले)/,
    /सांस\s*फूल/,
    /\b(saans|sans|saas|swas)\s+(lene\s+)?(me|mein|main|mai)\s+(bahut\s+)?(takleef|taklif|dikkat|pareshani|mushkil)\b/,
    /\b(saans|sans|saas)\s+(nahi|nahin|nhi)\s+(aa|aa\s+rahi|le)\b/,
    /\b(saans|sans|saas)\s+phool/,
  ],
  fainting: [
    /\b(faint|fainted|fainting|passed\s+out|passing\s+out|blacked\s+out|collapsed?|unconscious)\b/,
    /बेहोश/,
    /\bbehosh/,
  ],
};

export function detectEmergency(text: string): EmergencyCategory | null {
  const normalized = normalizeForMatching(text);
  for (const [category, patterns] of Object.entries(PATTERNS) as [EmergencyCategory, RegExp[]][]) {
    if (patterns.some((pattern) => pattern.test(normalized))) return category;
  }
  return null;
}
