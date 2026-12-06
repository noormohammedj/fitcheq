// App settings, replacing js/config.js. The Supabase anon key is public by design; access is enforced by row-level security.
// Override any value with an EXPO_PUBLIC_* variable at build time.
const env = process.env;

export const CONFIG = {
  supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://yyrxjsqhmfoncunjurga.supabase.co',
  supabaseAnonKey: env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5cnhqc3FobWZvbmN1bmp1cmdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI3MDg1NjIsImV4cCI6MjEwODI4NDU2Mn0.pp4huY6OKrDipxBQV-hMv-Olbha8VuEGTx3NQKheUno',
  gymLabel: 'Prozone · Dindigul', // shown on the sign-in screen
  loginDomain: 'login.fitcheq.inraasolution.com', // phone numbers map to <phone>@<loginDomain>
  appUrl: env.EXPO_PUBLIC_APP_URL ?? 'https://fitcheq.inraasolution.com', // used in the login message sent to new members
  // Shared trial logins for the Prozone demo week. They are public on purpose; their passwords cannot be changed.
  trialAccounts: [
    { as: 'owner', label: 'Owner', name: 'Prozone Owner', phone: '9000000001', password: 'Fit-vcy7-gvv8' },
    { as: 'trainer', label: 'Trainer', name: 'Priya Raman', phone: '9000000011', password: 'Fit-3uq9-tf8m' },
    { as: 'member', label: 'Member', name: 'Arjun Mehta', phone: '9000000101', password: 'Fit-6c3w-pyn4' },
  ],
} as const;
