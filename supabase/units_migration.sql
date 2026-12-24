-- Chạy MỘT lần. Từ Unit 9 trở đi không cần migration cho mỗi unit nữa.
BEGIN;

ALTER TABLE public.game_attempts
  DROP CONSTRAINT IF EXISTS game_attempts_challenge_check;

ALTER TABLE public.game_attempts
  ADD CONSTRAINT game_attempts_challenge_check CHECK (challenge ~ '^lesson[0-9]+_[a-z0-9]+$' OR challenge IN (
    'matching','picture','missing',
    'numbers_balloon','numbers_memory','numbers_collector','numbers_dice','numbers_spelling',
    'colors_pop','colors_paint','colors_detect','colors_sentence',
    'colors2_read','colors2_match','colors2_yesno','colors2_spell',
    'colors5_circle','colors5_yesno','colors5_write','colors5_build','colors5_answer','colors5_story','colors5_animal',
    'shapes_rescue','shapes_spell','shapes_count','shapes_paint','shapes_detect','shapes_train','shapes_yesno','shapes_robot',
    'shapes7_rescue','shapes7_spell','shapes7_count','shapes7_paint','shapes7_article','shapes7_train','shapes7_yesno','shapes7_robot',
    'shapes8_circle','shapes8_match','shapes8_write','shapes8_article','shapes8_read','shapes8_numbers'
  ));

NOTIFY pgrst, 'reload schema';
COMMIT;
