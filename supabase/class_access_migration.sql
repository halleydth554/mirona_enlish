-- Chạy một lần trong Supabase SQL Editor (sau student_class_migration.sql).
begin;
create table if not exists public.class_access (
  class_name text primary key check (char_length(class_name) between 1 and 40),
  max_lesson int not null check (max_lesson between 1 and 99)
);
alter table public.class_access enable row level security;
drop policy if exists class_read on public.class_access;
create policy class_read on public.class_access for select using (true);
drop policy if exists class_teacher on public.class_access;
create policy class_teacher on public.class_access for all to authenticated
  using (exists (select 1 from public.teachers t where t.id = auth.uid()))
  with check (exists (select 1 from public.teachers t where t.id = auth.uid()));
grant select on public.class_access to anon, authenticated;
grant insert, update, delete on public.class_access to authenticated;

-- Các lớp đang có học sinh được mở sẵn tới Lesson 9 để không ai bị khóa.
insert into public.class_access
select distinct upper(trim(regexp_replace(class_name, '\s+', ' ', 'g'))), 9 from public.students
where trim(coalesce(class_name, '')) not in ('', 'Alphabet')
on conflict do nothing;

-- Chặn đăng ký vào lớp chưa mở.
create or replace function public.register_student(p_device_id text, p_name text, p_class_name text)
returns public.students language plpgsql security definer set search_path = public as $$
declare
  v_student public.students;
  v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_class text := upper(trim(regexp_replace(coalesce(p_class_name, ''), '\s+', ' ', 'g')));
begin
  if char_length(v_name) not between 1 and 40 or char_length(v_class) not between 1 and 40 then
    raise exception 'Tên và lớp phải có từ 1 đến 40 ký tự';
  end if;
  if not exists (select 1 from public.class_access where class_name = v_class) then
    raise exception 'Lớp này chưa được cô mở';
  end if;
  v_student := public.register_student(p_device_id, v_name);
  update public.students set class_name = v_class where id = v_student.id returning * into v_student;
  return v_student;
end;
$$;
revoke execute on function public.register_student(text,text) from anon, authenticated;
notify pgrst, 'reload schema';
commit;
