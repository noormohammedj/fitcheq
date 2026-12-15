create function public.fq_can_access_member(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.fq_members m
    join public.fq_profiles p on p.id = m.profile_id and p.gym_id = m.gym_id and p.role = 'member'
    where m.profile_id = p_id and m.gym_id = (select public.fq_app_gym()) and
      case (select public.fq_app_role_of_me())
        when 'admin' then true
        when 'trainer' then m.trainer_id = (select auth.uid())
        when 'member' then m.profile_id = (select auth.uid())
        else false
      end
  )
$$;
revoke execute on function public.fq_can_access_member(uuid) from public, anon;
grant execute on function public.fq_can_access_member(uuid) to authenticated;

alter policy fq_profiles_read on public.fq_profiles using (
  gym_id = (select public.fq_app_gym()) and
  (role <> 'member' or (select public.fq_is_admin()) or id = (select auth.uid()) or public.fq_can_access_member(id)));

-- Require both the child row and its referenced member to be in scope.
do $$
declare t text;
begin
  foreach t in array array['fq_payments', 'fq_member_meals', 'fq_workout_assignments', 'fq_diet_logs', 'fq_weight_logs', 'fq_notices'] loop
    execute format('create policy fq_member_scope on public.%I as restrictive for all to authenticated
      using (member_id is null or public.fq_can_access_member(member_id))
      with check (member_id is null or public.fq_can_access_member(member_id))', t);
  end loop;
end $$;

create or replace function public.fq_trainer_members() returns table (
  profile_id uuid, gym_id uuid, trainer_id uuid, diet_type text, goal text,
  start_weight numeric, current_weight numeric, target_weight numeric, height_cm int,
  joined_on date, ideal_weight numeric
)
language sql stable security definer set search_path = '' as $$
  select m.profile_id, m.gym_id, m.trainer_id, m.diet_type, m.goal,
    m.start_weight, m.current_weight, m.target_weight, m.height_cm, m.joined_on, m.ideal_weight
  from public.fq_members m
  where public.fq_can_access_member(m.profile_id) and (select public.fq_app_role_of_me()) = 'trainer'
$$;

create or replace function public.fq_trainer_save_body(p_id uuid, p_body jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.fq_members;
begin
  b := jsonb_populate_record(null::public.fq_members, p_body);
  update public.fq_members set height_cm = b.height_cm, goal = b.goal, start_weight = b.start_weight,
    target_weight = b.target_weight, ideal_weight = b.ideal_weight, diet_type = b.diet_type
  where profile_id = p_id and public.fq_can_access_member(profile_id)
    and (select public.fq_app_role_of_me()) = 'trainer';
  if not found then raise exception 'Member unavailable' using errcode = '42501'; end if;
end $$;

create or replace function public.fq_mark_my_workout(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_status not in ('assigned', 'done', 'skipped') then raise exception 'Bad status'; end if;
  update public.fq_workout_assignments set status = p_status, marked_by = auth.uid(), marked_at = now()
  where id = p_id and member_id = auth.uid()
    and gym_id = (select public.fq_app_gym()) and (select public.fq_app_role_of_me()) = 'member';
  if not found then raise exception 'Workout not found'; end if;
end $$;
