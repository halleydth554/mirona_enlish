-- Run once in the existing project; preserves Lesson 1 data.
begin;
alter table public.game_attempts drop constraint if exists game_attempts_challenge_check;
alter table public.game_attempts add constraint game_attempts_challenge_check check (challenge in ('matching','picture','missing','numbers_balloon','numbers_memory','numbers_collector','numbers_dice','numbers_spelling'));
commit;
notify pgrst, 'reload schema';
