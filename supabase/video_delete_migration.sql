-- Cho giáo viên xóa kết quả (video) của học sinh mình.
begin;
grant delete on public.game_attempts to authenticated;
drop policy if exists attempt_teacher_delete on public.game_attempts;
create policy attempt_teacher_delete on public.game_attempts for delete to authenticated using (
  exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
);
commit;
