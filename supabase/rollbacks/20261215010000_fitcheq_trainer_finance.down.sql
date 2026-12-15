drop function public.fq_trainer_members(), public.fq_trainer_save_body(uuid, jsonb);
drop table public.fq_trainer_salaries;
alter policy fq_fee_plans_read on public.fq_fee_plans using (gym_id = (select public.fq_app_gym()));
alter policy fq_members_read on public.fq_members
  using (gym_id = (select public.fq_app_gym()) and ((select public.fq_is_staff()) or profile_id = (select auth.uid())));
alter policy fq_members_staff_update on public.fq_members
  using (gym_id = (select public.fq_app_gym()) and (select public.fq_is_staff()))
  with check (gym_id = (select public.fq_app_gym()));
alter policy fq_payments_read on public.fq_payments
  using (gym_id = (select public.fq_app_gym()) and ((select public.fq_is_admin()) or member_id = (select auth.uid())));
alter policy fq_notices_read on public.fq_notices
  using (gym_id = (select public.fq_app_gym()) and ((select public.fq_is_staff()) or member_id is null or member_id = (select auth.uid())));
alter policy fq_notices_staff on public.fq_notices with check (gym_id = (select public.fq_app_gym()) and (select public.fq_is_staff()));
