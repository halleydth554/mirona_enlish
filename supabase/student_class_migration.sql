-- Run once in the Supabase SQL Editor for an existing Mirona project.
begin;

create or replace function public.register_student(p_device_id text, p_name text, p_class_name text)
returns public.students
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student public.students;
  v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_class text := upper(trim(regexp_replace(coalesce(p_class_name, ''), '\s+', ' ', 'g')));
begin
  if char_length(v_name) not between 1 and 40 or char_length(v_class) not between 1 and 40 then
    raise exception 'Tên và lớp phải có từ 1 đến 40 ký tự';
  end if;

  v_student := public.register_student(p_device_id, v_name);
  update public.students
  set class_name = v_class
  where id = v_student.id
  returning * into v_student;

  return v_student;
end;
$$;

revoke all on function public.register_student(text,text,text) from public, anon, authenticated;
grant execute on function public.register_student(text,text,text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
