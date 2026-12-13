-- Fitcheq login hardening: a login (mobile number, on/off, role, gym) can only be changed by the owner-only Edge Function
-- fitcheq-admin-users, which runs as the service role. Before this, an owner could also change these columns straight on the table, which skips the
-- function's checks (the trial logins stay protected) and can leave a login out of step with its sign-in email (change `phone` and the person can no
-- longer sign in). The apps never update fq_profiles directly, so nothing else changes. Reading is untouched, and the owner can still correct a name.
-- Down script: supabase/rollbacks/20261213000000_fitcheq_login_hardening.down.sql

revoke insert, update, delete on public.fq_profiles from authenticated;
grant update (full_name) on public.fq_profiles to authenticated;
