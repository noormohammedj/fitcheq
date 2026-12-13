// Removes personal data and secrets from anything that is logged, before it leaves the device.
// Logs may carry: event names, screen names, table names, status codes, durations, app and OS versions, and anonymous ids.
// They must never carry: phone numbers, names, emails, passwords, tokens, keys, message text. This file is the one place that enforces it.

const REDACTED = '[redacted]';
// a key whose value is never logged, whatever it holds
const SENSITIVE_KEY = /(pass|pwd|token|secret|auth|apikey|api_key|cookie|jwt|phone|mobile|email|name|address|otp|whatsapp|credential|label|text)/i;

const PATTERNS: [RegExp, string][] = [
  [/eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{3,}/g, '[token]'],            // JWTs (Supabase sessions and keys)
  [/\bsb_(?:publishable|secret)_[\w-]+/g, '[key]'],              // Supabase keys
  [/\bBearer\s+[\w.~+/=-]+/gi, 'Bearer [token]'],
  [/\bFit-[a-z0-9]{4}-[a-z0-9]{4}\b/gi, '[password]'],            // the generated temporary passwords
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],                   // includes the <phone>@login... sign-in addresses
  [/(?<![\d.])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/g, '[phone]'], // Indian mobile numbers, with or without +91 or a space
  [/(?<![\d.])\d{10,12}(?![\d])/g, '[number]'],                  // any other long digit run
];

const MAX_STRING = 500, MAX_DEPTH = 4, MAX_KEYS = 40, MAX_ITEMS = 20;

export function scrubString(s: string): string {
  let out = s;
  for (const [re, to] of PATTERNS) out = out.replace(re, to);
  return out.length > MAX_STRING ? out.slice(0, MAX_STRING) + '…' : out;
}

// keeps the address and path, drops every query value (filters like phone=eq.… live there): "/rest/v1/fq_members?select&phone"
export function scrubUrl(url: string): string {
  try {
    const u = new URL(url);
    const keys = [...new Set([...u.searchParams.keys()])];
    return u.origin + scrubString(u.pathname) + (keys.length ? '?' + keys.map((k) => scrubString(k)).join('&') : '');
  } catch { return scrubString(url.split('?')[0]); }
}

export function scrubValue(v: unknown, depth = 0, key = ''): unknown {
  if (key && SENSITIVE_KEY.test(key)) return v == null || v === '' ? v : REDACTED;
  if (v == null || typeof v === 'number' || typeof v === 'boolean') return v;
  if (typeof v === 'string') return scrubString(v);
  if (typeof v === 'bigint' || typeof v === 'symbol') return String(v);
  if (typeof v === 'function') return '[function]';
  if (depth >= MAX_DEPTH) return '[deep]';
  if (v instanceof Error) return { type: v.name, message: scrubString(v.message) };   // not "name": that key is always redacted
  if (Array.isArray(v)) return v.slice(0, MAX_ITEMS).map((x) => scrubValue(x, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, MAX_KEYS)) out[k] = scrubValue(x, depth + 1, k);
  return out;
}

export const scrubData = (data?: Record<string, unknown>): Record<string, unknown> | undefined => (data ? (scrubValue(data) as Record<string, unknown>) : undefined);
