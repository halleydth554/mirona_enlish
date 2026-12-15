-- Run AFTER Lesson 5 migration; retains all Lesson 1–5 challenge IDs.
BEGIN;
ALTER TABLE public.game_attempts DROP CONSTRAINT IF EXISTS game_attempts_challenge_check;
ALTER TABLE public.game_attempts ADD CONSTRAINT game_attempts_challenge_check CHECK (challenge IN (
'matching','picture','missing','numbers_balloon','numbers_memory','numbers_collector','numbers_dice','numbers_spelling',
'colors_pop','colors_paint','colors_detect','colors_sentence','colors2_read','colors2_match','colors2_yesno','colors2_spell',
'colors5_circle','colors5_yesno','colors5_write','colors5_build','colors5_answer','colors5_story','colors5_animal',
'shapes_rescue','shapes_spell','shapes_count','shapes_paint','shapes_detect','shapes_train','shapes_yesno','shapes_robot'));
NOTIFY pgrst, 'reload schema';
COMMIT;
