// The app's logging, one API for web, Android and iOS. Everything goes through here so nothing personal can slip out:
//   log.info / warn / error(event, data)   log lines           log.event(name, data)  a usage event (what people do)
//   log.screen(route)                      a screen was shown  log.time(name)         measures how long something took
//   log.setUser(profileId, role, gymId)    who, by anonymous id only (never a name or number)
// Only CRITICAL events leave the device: log.error() (a crash, a screen that failed to draw, a server error) is reported to the error
// tracker (GlitchTip, through the Sentry SDK) when EXPO_PUBLIC_SENTRY_DSN is set. Everything else (info, warn, usage, screens, calls) stays
// on the device: it prints to the console on staging and in development, and the last 150 lines travel as breadcrumbs with a critical
// event, so a report shows what led up to it. With no DSN (tests, a fresh checkout) nothing leaves the device.
// The free hosted plan allows 1,000 events a month, so reporting is also throttled (see shouldSend). Event names are dotted and lowercase:
// "auth.signin.failed", "net.server_error". Data values are short facts, never text people typed.
import * as Sentry from '@sentry/react-native';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { CONFIG } from '@/config';
import { scrubData, scrubString, scrubUrl, scrubValue } from '@/lib/telemetry/scrub';

type Data = Record<string, unknown>;
type Level = 'debug' | 'info' | 'warn' | 'error';

const consoleOn = process.env.NODE_ENV !== 'test' && (__DEV__ || CONFIG.env === 'staging');
const enabled = () => !!CONFIG.sentryDsn;

function toConsole(level: Level, event: string, data?: Data) {
  const loud = level === 'error' || level === 'warn';
  if (!loud && (!consoleOn || enabled())) return;      // with Sentry on, quieter levels are already recorded there (the console would duplicate them as breadcrumbs)
  if (process.env.NODE_ENV === 'test') return;
  const fn = level === 'debug' ? console.debug : level === 'info' ? console.info : level === 'warn' ? console.warn : console.error;
  fn('[fitcheq] ' + event, data ?? '');
}

function emit(level: Level, event: string, data?: Data) {
  const clean = scrubData(data);
  toConsole(level, event, clean);
  Sentry.addBreadcrumb({ category: event.split('.')[0], message: event, level: level === 'warn' ? 'warning' : level, data: clean });
}

export const log = {
  debug: (event: string, data?: Data) => emit('debug', event, data),
  info: (event: string, data?: Data) => emit('info', event, data),
  warn: (event: string, data?: Data) => emit('warn', event, data),
  // CRITICAL: reported to the error tracker as an issue (the only call that sends anything). Pass the Error when there is one.
  error: (event: string, error?: unknown, data?: Data) => {
    const clean = scrubData({ ...data, ...(error ? { error: error instanceof Error ? error : String(error) } : {}) });
    emit('error', event, clean);
    if (!enabled()) return;
    Sentry.withScope((scope) => {
      scope.setTag('event', event);
      if (clean) scope.setContext('details', clean);
      if (error instanceof Error) Sentry.captureException(error); else Sentry.captureMessage(scrubString(event + (error ? ': ' + String(error) : '')), 'error');
    });
  },
  // what people do (usage): a breadcrumb that travels with a later critical event; never sent on its own
  event: (name: string, data?: Data) => emit('info', name, data),
  // high-volume facts (every database read): the same, at the quietest level
  trace: (name: string, data?: Data) => emit('debug', name, data),
  screen: (route: string) => emit('info', 'screen.view', { screen: route }),
  time: (name: string, data?: Data) => {
    const t0 = Date.now();
    return (extra?: Data) => { const ms = Date.now() - t0; emit(ms > 3000 ? 'warn' : 'info', name, { ...data, ...extra, ms }); return ms; };
  },
  setUser: (profileId: string, role: string, gymId: string) => {
    Sentry.setUser({ id: profileId });                       // an anonymous uuid: no username, email or address
    Sentry.setTag('role', role); Sentry.setTag('gym', gymId);
  },
  clearUser: () => { Sentry.setUser(null); Sentry.setTag('role', undefined as unknown as string); Sentry.setTag('gym', undefined as unknown as string); },
};

// ---- SDK start-up and the last scrub before anything is sent ----
type AnyEvent = Record<string, any>;

export function scrubEvent<T extends AnyEvent>(ev: T): T {
  const e = ev as AnyEvent;
  if (typeof e.message === 'string') e.message = scrubString(e.message);
  for (const x of e.exception?.values ?? []) { if (typeof x.value === 'string') x.value = scrubString(x.value); }
  if (e.request) { if (e.request.url) e.request.url = scrubUrl(e.request.url); delete e.request.cookies; delete e.request.headers; delete e.request.data; e.request.query_string = undefined; }
  if (e.extra) e.extra = scrubValue(e.extra);
  if (e.contexts) e.contexts = scrubValue(e.contexts);
  if (e.tags) e.tags = scrubValue(e.tags);
  if (e.breadcrumbs) e.breadcrumbs = e.breadcrumbs.map(scrubBreadcrumb);
  if (e.user) e.user = { id: e.user.id };                    // keep only the anonymous id
  return ev;
}

export function scrubBreadcrumb<T extends AnyEvent>(b: T): T {
  const x = b as AnyEvent;
  if (typeof x.message === 'string') x.message = scrubString(x.message);
  if (x.data) {
    if (typeof x.data.url === 'string') x.data.url = scrubUrl(x.data.url);
    // tap breadcrumbs name the thing that was tapped; labels can be a person's name ("Arjun Mehta"), so keep the component type only
    if (x.category === 'ui.tap' || x.category === 'ui.click' || x.category === 'touch') { delete x.data.label; delete x.data['ui.element.text']; }
    x.data = scrubValue(x.data);
  }
  return b;
}

// ---- keep within the free plan: ignore noise, report each problem once in a while, cap each app session ----
// connection trouble is the person's network, not a bug (it is still a warning on the device)
export const IGNORED_ERRORS = [/Network request failed/i, /Failed to fetch/i, /Load failed/i, /NetworkError/i, /AbortError/i, /ResizeObserver loop/i, /cancell?ed/i];
const REPEAT_MS = 10 * 60 * 1000, MAX_PER_SESSION = 15;
const lastSent = new Map<string, number>();
let sentThisSession = 0;
export const resetThrottle = () => { lastSent.clear(); sentThisSession = 0; };

export function shouldSend(ev: AnyEvent, now = Date.now()): boolean {
  if (sentThisSession >= MAX_PER_SESSION) return false;
  const first = ev.exception?.values?.[0];
  const key = String(first ? (first.type ?? '') + ':' + String(first.value ?? '').slice(0, 80) : ev.message ?? 'event');
  const last = lastSent.get(key);
  if (last !== undefined && now - last < REPEAT_MS) return false;
  lastSent.set(key, now); sentThisSession++;
  return true;
}

let started = false;
export function initLogging() {
  if (started) return; started = true;
  const version = Constants.expoConfig?.version ?? 'unknown';
  if (enabled()) {
    Sentry.init({
      dsn: CONFIG.sentryDsn,
      environment: CONFIG.env,
      ...(Platform.OS === 'web' ? { release: 'fitcheq-web@' + version } : {}),   // phones get package@version+build from the native side
      sendDefaultPii: false,
      attachStacktrace: true,
      maxBreadcrumbs: 150,
      // errors only: no structured logs, no performance traces, no session pings (each would use up the free plan's event quota)
      enableLogs: false,
      tracesSampleRate: 0,
      enableAutoSessionTracking: false,
      ignoreErrors: IGNORED_ERRORS,
      beforeSend: (ev) => (shouldSend(ev as AnyEvent) ? scrubEvent(ev) : null),
      beforeBreadcrumb: (b) => scrubBreadcrumb(b),
    });
    Sentry.setTag('platform', Platform.OS);
    Sentry.setTag('app_version', version);
  }
  emit('info', 'app.start', { platform: Platform.OS, os: String(Platform.Version), version, env: CONFIG.env, remote_logging: enabled() });
}
