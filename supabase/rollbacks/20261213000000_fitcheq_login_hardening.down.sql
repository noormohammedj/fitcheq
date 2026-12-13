-- Reverses 20261213000000_fitcheq_login_hardening.sql: back to the table-wide grants the core migration gave.
revoke update (full_name) on public.fq_profiles from authenticated;
grant select, insert, update, delete on public.fq_profiles to authenticated;
