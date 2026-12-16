alter policy fq_fee_plans_read on public.fq_fee_plans
  using (gym_id = (select public.fq_app_gym()) and (select public.fq_app_role_of_me()) <> 'trainer');

alter policy fq_members_read on public.fq_members
  using (gym_id = (select public.fq_app_gym()) and
    ((select public.fq_is_admin()) or ((select public.fq_app_role_of_me()) = 'member' and profile_id = (select auth.uid()))));
alter policy fq_members_staff_update on public.fq_members
  using (gym_id = (select public.fq_app_gym()) and (select public.fq_is_admin()))
  with check (gym_id = (select public.fq_app_gym()) and (select public.fq_is_admin()));

alter policy fq_payments_read on public.fq_payments
  using (gym_id = (select public.fq_app_gym()) and
    ((select public.fq_is_admin()) or ((select public.fq_app_role_of_me()) = 'member' and member_id = (select auth.uid()))));
alter policy fq_notices_read on public.fq_notices
  using (gym_id = (select public.fq_app_gym()) and (
    (select public.fq_is_admin()) or
    ((select public.fq_app_role_of_me()) = 'trainer' and kind <> 'payment') or
    ((select public.fq_app_role_of_me()) = 'member' and (member_id is null or member_id = (select auth.uid())))));
alter policy fq_notices_staff on public.fq_notices
  with check (gym_id = (select public.fq_app_gym()) and (select public.fq_is_staff()) and
    (kind <> 'payment' or (select public.fq_is_admin())));

create table public.fq_trainer_salaries (
  profile_id uuid primary key references public.fq_trainers(profile_id) on delete cascade,
  salary_paise bigint not null check (salary_paise >= 0)
);
alter table public.fq_trainer_salaries enable row level security;
revoke all on public.fq_trainer_salaries from anon, authenticated;
grant select on public.fq_trainer_salaries to authenticated;
create policy fq_salary_owner on public.fq_trainer_salaries for select to authenticated
  using ((select public.fq_is_admin()) and exists (
    select 1 from public.fq_trainers t where t.profile_id = fq_trainer_salaries.profile_id
      and t.gym_id = (select public.fq_app_gym())
  ));

-- Keep the trainer's gym-wide roster and performance views without exposing billing columns.
create function public.fq_trainer_members() returns table (
  profile_id uuid, gym_id uuid, trainer_id uuid, diet_type text, goal text,
  start_weight numeric, current_weight numeric, target_weight numeric, height_cm int,
  joined_on date, ideal_weight numeric
)
language sql stable security definer set search_path = '' as $$
  select m.profile_id, m.gym_id, m.trainer_id, m.diet_type, m.goal,
    m.start_weight, m.current_weight, m.target_weight, m.height_cm, m.joined_on, m.ideal_weight
  from public.fq_members m
  where m.gym_id = (select public.fq_app_gym()) and (select public.fq_app_role_of_me()) = 'trainer'
$$;

create function public.fq_trainer_save_body(p_id uuid, p_body jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.fq_members;
begin
  b := jsonb_populate_record(null::public.fq_members, p_body);
  update public.fq_members set height_cm = b.height_cm, goal = b.goal, start_weight = b.start_weight,
    target_weight = b.target_weight, ideal_weight = b.ideal_weight, diet_type = b.diet_type
  where profile_id = p_id and gym_id = (select public.fq_app_gym())
    and (select public.fq_app_role_of_me()) = 'trainer';
  if not found then raise exception 'Member unavailable' using errcode = '42501'; end if;
end $$;

revoke execute on function public.fq_trainer_members(), public.fq_trainer_save_body(uuid, jsonb) from public, anon;
grant execute on function public.fq_trainer_members(), public.fq_trainer_save_body(uuid, jsonb) to authenticated;
