// App settings, replacing js/config.js. One place for both environments, used the same way by the web, Android and iOS apps.
//   staging: the default while developing (`npm start`, `npm run web`, debug builds) and for EAS "development" and "preview" builds
//   prod:    the default for release builds and web exports. The prod Supabase project is shared with another product.
// Choose one explicitly with EXPO_PUBLIC_APP_ENV=staging|prod. Write EXPO_PUBLIC_ names out in full as process.env.EXPO_PUBLIC_...,
// or Expo does not fill them into the built app. Supabase addresses and publishable (anon) keys are public by design; row-level
// security enforces access. Secret keys and access tokens never belong in this app.

type Role = 'owner' | 'trainer' | 'member';
const ACCOUNTS = [
  { as: 'owner', label: 'Owner', name: 'Prozone Owner', phone: '9000000001' },
  { as: 'trainer', label: 'Trainer', name: 'Priya Raman', phone: '9000000011' },
  { as: 'member', label: 'Member', name: 'Arjun Mehta', phone: '9000000101' },
] as const;
// buttons on the sign-in screen, only for the accounts whose password is known
const trial = (passwords: Record<Role, string | undefined>) => ACCOUNTS.flatMap((a) => { const password = passwords[a.as]; return password ? [{ ...a, password }] : []; });

const ENVIRONMENTS = {
  prod: {
    supabaseUrl: 'https://yyrxjsqhmfoncunjurga.supabase.co',
    supabaseAnonKey:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5cnhqc3FobWZvbmN1bmp1cmdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI3MDg1NjIsImV4cCI6MjEwODI4NDU2Mn0.pp4huY6OKrDipxBQV-hMv-Olbha8VuEGTx3NQKheUno',
    gymLabel: 'Prozone · Dindigul', // shown on the sign-in screen
    appUrl: 'https://fitcheq.inraasolution.com', // used in the login message sent to new members
    // Shared trial logins for the Prozone demo week. They are public on purpose; their passwords cannot be changed.
    // The condition is settled at build time, so a staging build leaves these passwords out altogether.
    trialAccounts: trial(process.env.EXPO_PUBLIC_APP_ENV === 'staging' ? { owner: undefined, trainer: undefined, member: undefined }
      : { owner: 'Fit-vcy7-gvv8', trainer: 'Fit-3uq9-tf8m', member: 'Fit-6c3w-pyn4' }),
  },
  staging: {
    supabaseUrl: 'https://pjixyuqdympqjfaoqclr.supabase.co',
    supabaseAnonKey: 'sb_publishable_oY3NPj09LV_wsKum4t20tg_f8fWAssB',
    gymLabel: 'Prozone · Dindigul (staging)',
    appUrl: process.env.EXPO_PUBLIC_APP_URL || 'http://localhost:8081', // a deployed staging site passes its own address
    // Not kept in git: `npm run staging:logins` writes them to .env.development.local, which only development runs read.
    trialAccounts: trial({ owner: process.env.EXPO_PUBLIC_STAGING_OWNER_PASSWORD, trainer: process.env.EXPO_PUBLIC_STAGING_TRAINER_PASSWORD, member: process.env.EXPO_PUBLIC_STAGING_MEMBER_PASSWORD }),
  },
};

const named: string = process.env.EXPO_PUBLIC_APP_ENV || (__DEV__ ? 'staging' : 'prod'); // typed here: a clean checkout has no Expo types
if (named !== 'prod' && named !== 'staging') throw new Error('EXPO_PUBLIC_APP_ENV must be "staging" or "prod", not "' + named + '"');
const chosen = named as keyof typeof ENVIRONMENTS;

export const CONFIG = {
  env: chosen,
  ...ENVIRONMENTS[chosen],
  loginDomain: 'login.fitcheq.inraasolution.com', // phone numbers map to <phone>@<loginDomain>
};
