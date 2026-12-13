// Logs every call the app makes to Supabase: what kind, which table or function, the status and how long it took.
// Never the request or response body, never query values (phone filters live there), never headers.
import { log } from '@/lib/log';

export interface NetInfo { kind: 'db' | 'rpc' | 'auth' | 'function' | 'storage' | 'other'; target: string }

// "/rest/v1/fq_members?select=..." -> db, fq_members;  "/auth/v1/token?grant_type=password" -> auth, token;  "/functions/v1/fitcheq-admin-users" -> function
export function classify(url: string): NetInfo {
  let path = url;
  try { path = new URL(url).pathname; } catch { path = url.split('?')[0]; }
  const m = path.match(/^\/(rest|auth|functions|storage)\/v1\/(.*)$/);
  if (!m) return { kind: 'other', target: path.split('/').slice(0, 3).join('/') };
  const rest = m[2].replace(/^\/+/, '');
  if (m[1] === 'rest') return rest.startsWith('rpc/') ? { kind: 'rpc', target: rest.slice(4).split('/')[0] } : { kind: 'db', target: rest.split('/')[0] };
  if (m[1] === 'auth') return { kind: 'auth', target: rest.split('/')[0] || 'auth' };
  if (m[1] === 'functions') return { kind: 'function', target: rest.split('/')[0] };
  return { kind: 'storage', target: rest.split('/')[0] };
}

const SLOW_MS = 2000;

export async function loggedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
  const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? (input as Request).method : 'GET') ?? 'GET').toUpperCase();
  const info = classify(url);
  const t0 = Date.now();
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch (e) {
    // no connection, a timeout or a blocked request: the most common cause of "it does not work"
    log.warn('net.failed', { ...info, method, ms: Date.now() - t0, error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
  const ms = Date.now() - t0, data = { ...info, method, status: res.status, ms };
  const write = method !== 'GET' && method !== 'HEAD';
  // sign-in with a wrong password is an expected 400: the sign-in code logs it with a reason, so it is not a network problem
  const expected = info.kind === 'auth' && (res.status === 400 || res.status === 401 || res.status === 422);
  if (res.status >= 500) log.error('net.server_error', `${info.kind}/${info.target} ${res.status}`, data);   // the one critical case
  else if (res.status >= 400 && !expected) log.warn('net.client_error', data);
  else if (ms >= SLOW_MS) log.warn('net.slow', data);
  else if (write && info.kind === 'db') log.event('db.write', data);          // what people saved: a usage event
  else if (info.kind === 'function') log.event('function.call', data);
  else log.trace('net.ok', data);                                             // reads: a breadcrumb only, to keep volume down
  return res;
}
