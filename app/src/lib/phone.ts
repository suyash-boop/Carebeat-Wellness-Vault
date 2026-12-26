/**
 * Normalises an Indian mobile number to E.164 (`+91XXXXXXXXXX`).
 * Accepts `98765 43210`, `098765-43210`, `+91 98765 43210`, etc.
 * Returns `null` when the input is not a valid Indian mobile number.
 */
export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let local = digits;
  if (digits.length === 12 && digits.startsWith('91')) local = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) local = digits.slice(1);

  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
}

/** `+919876543210` → `+91 98765 43210`. Other formats are returned unchanged. */
export function formatIndianMobile(e164: string): string {
  const match = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return match ? `+91 ${match[1]} ${match[2]}` : e164;
}
