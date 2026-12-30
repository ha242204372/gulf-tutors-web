-- Demo tutors are marked, so production can leave them out of every public page. Nothing is deleted.
ALTER TABLE tutors ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION mark_demo_tutor() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.is_demo := NEW.slug LIKE 'showcase-tutor-%'
  OR NEW.slug IN ('ayesha-rahman','omar-elsayed','fatima-hassan','james-whitaker','mariam-nasser','hassan-raza','layla-haddad','yusuf-karim','sarah-mitchell','noura-farouk')
  OR EXISTS(SELECT FROM accounts WHERE id=NEW.teacher_account AND (email LIKE '%@example.invalid' OR test_account));
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS mark_demo_tutor ON tutors;
CREATE TRIGGER mark_demo_tutor BEFORE INSERT OR UPDATE ON tutors FOR EACH ROW EXECUTE FUNCTION mark_demo_tutor();
-- A tutor follows the account when an admin turns the test mark on or off.
CREATE OR REPLACE FUNCTION mark_demo_account() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE tutors SET is_demo=is_demo WHERE teacher_account=NEW.id;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS mark_demo_account ON accounts;
CREATE TRIGGER mark_demo_account AFTER UPDATE OF test_account,email ON accounts FOR EACH ROW EXECUTE FUNCTION mark_demo_account();
UPDATE tutors SET is_demo=is_demo;
-- The sample profiles carried invented results ("96% pass rate"). They now say only what the sample teaches.
UPDATE tutors SET exam_highlight_en=v.en,exam_highlight_ar=v.ar FROM (VALUES
 ('ayesha-rahman','IGCSE and IB maths and physics','رياضيات وفيزياء IGCSE و IB'),
 ('omar-elsayed','Qudurat quantitative and Tahsili maths','القدرات الكمي ورياضيات التحصيلي'),
 ('fatima-hassan','Quran, Tajweed and Arabic','القرآن والتجويد والعربية'),
 ('james-whitaker','IB and IGCSE maths, physics and chemistry','رياضيات وفيزياء وكيمياء IB و IGCSE'),
 ('mariam-nasser','IGCSE English and Arabic','الإنجليزية والعربية لمسار IGCSE'),
 ('hassan-raza','IGCSE and IB chemistry and biology','كيمياء وأحياء IGCSE و IB'),
 ('layla-haddad','IB and IGCSE English and biology','الإنجليزية والأحياء لمساري IB و IGCSE'),
 ('yusuf-karim','Qudurat, Tahsili and IGCSE sciences','القدرات والتحصيلي وعلوم IGCSE'),
 ('sarah-mitchell','A Level and IGCSE maths','رياضيات A Level و IGCSE'),
 ('noura-farouk','Qudurat verbal, Arabic and Quran','القدرات اللفظي والعربية والقرآن')) v(slug,en,ar) WHERE tutors.slug=v.slug;
-- Arabic text for live courses. Empty means the page shows the English text.
ALTER TABLE courses ADD COLUMN IF NOT EXISTS title_ar text;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS overview_ar text;
