-- Sample tutors and illustrative results only. Do not seed public deployments.
-- Idempotent seed matching the v1 curricula, tutors, and packages.
-- Re-running leaves existing slugs unchanged.

INSERT INTO curricula (slug, name_en, name_ar, description_en, description_ar)
VALUES
  (
    'igcse',
    'Cambridge IGCSE / O & A Levels',
    'كامبريدج IGCSE / O و A Levels',
    'Cambridge IGCSE, O Level, and A Level pathways for GCC international schools.',
    'مسارات كامبريدج IGCSE و O Level و A Level لمدارس الخليج الدولية.'
  ),
  (
    'ib',
    'IB Maths & Sciences',
    'رياضيات وعلوم البكالوريا الدولية IB',
    'IB Middle Years and Diploma mathematics and science support.',
    'دعم رياضيات وعلوم البكالوريا الدولية للمرحلة المتوسطة والدبلوم.'
  ),
  (
    'qudurat',
    'Saudi Qudurat & Tahsili',
    'القدرات والتحصيلي السعودي',
    'Saudi Qudurat quantitative and verbal papers plus Tahsili science preparation.',
    'اختبارات القدرات الكمي واللفظي مع التحضير لاختبار التحصيلي العلمي.'
  ),
  (
    'quran',
    'Quran & Arabic for Non-Arabs',
    'القرآن والعربية لغير الناطقين بها',
    'Tajweed, Quran memorisation support, and Arabic for non-Arabic speakers.',
    'التجويد ودعم حفظ القرآن والعربية لغير الناطقين بها.'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tutors (
  slug, full_name, full_name_ar, origin_country, origin_country_ar, gender, languages,
  bio_en, bio_ar, exam_highlight_en, exam_highlight_ar, years_experience,
  monthly_price_aed, monthly_price_sar, grades, initials, accent, is_verified, is_active
)
VALUES
  (
    'ayesha-rahman', 'Ayesha Rahman', 'عائشة رحمن', 'Pakistan', 'باكستان', 'female',
    ARRAY['English', 'Urdu'],
    'IGCSE and IB mathematics and physics tutor focused on exam technique.',
    'معلّمة رياضيات وفيزياء لمساري IGCSE و IB مع تركيز على أسلوب الامتحان.',
    '96% A/A* IGCSE Maths pass rate', 'نسبة نجاح 96٪ بدرجة A/A* في رياضيات IGCSE',
    8, 799, 819, ARRAY['g9-10', 'g11-12'], 'AR', '#1B7A5A', TRUE, TRUE
  ),
  (
    'omar-elsayed', 'Omar El-Sayed', 'عمر السيد', 'Egypt', 'مصر', 'male',
    ARRAY['Arabic', 'English'],
    'Qudurat quantitative and Tahsili maths coach for Saudi university entry.',
    'مدرب القدرات الكمي ورياضيات التحصيلي للقبول الجامعي في السعودية.',
    'Avg. +14 Qudurat points after 8 weeks', 'متوسط ارتفاع 14 درجة في القدرات بعد 8 أسابيع',
    9, 749, 769, ARRAY['g11-12', 'university'], 'OE', '#0B1F3A', TRUE, TRUE
  ),
  (
    'fatima-hassan', 'Fatima Al-Hassan', 'فاطمة الحسن', 'Jordan', 'الأردن', 'female',
    ARRAY['Arabic', 'English'],
    'Quran, Tajweed, and Arabic tutor for non-Arabic speaking families.',
    'معلّمة قرآن وتجويد وعربية للأسر غير الناطقة بالعربية.',
    'Ijazah-track Tajweed; 120+ GCC students', 'تجويد على مسار الإجازة؛ أكثر من 120 طالباً في الخليج',
    11, 699, 719, ARRAY['g6-8', 'g9-10', 'g11-12', 'adult'], 'FH', '#8A6A32', TRUE, TRUE
  ),
  (
    'james-whitaker', 'James Whitaker', 'جيمس ويتاكر', 'United Kingdom', 'المملكة المتحدة', 'male',
    ARRAY['English'],
    'IB and IGCSE mathematics, physics, and chemistry specialist.',
    'متخصص رياضيات وفيزياء وكيمياء لمساري IB و IGCSE.',
    'IB HL Maths: 86% scored 6 or 7', 'رياضيات IB المستوى العالي: 86٪ حصلوا على 6 أو 7',
    12, 899, 919, ARRAY['g9-10', 'g11-12'], 'JW', '#163056', TRUE, TRUE
  ),
  (
    'mariam-nasser', 'Mariam Nasser', 'مريم ناصر', 'Egypt', 'مصر', 'female',
    ARRAY['Arabic', 'English', 'French'],
    'IGCSE English and Arabic tutor for bilingual GCC students.',
    'معلّمة لغة إنجليزية وعربية لمسار IGCSE للطلاب ثنائيي اللغة في الخليج.',
    'IGCSE English: 91% A*–B in last cohort', 'لغة إنجليزية IGCSE: 91٪ بين A* و B في آخر دفعة',
    7, 779, 799, ARRAY['g6-8', 'g9-10', 'g11-12'], 'MN', '#1B7A5A', TRUE, TRUE
  ),
  (
    'hassan-raza', 'Hassan Raza', 'حسن رضا', 'Pakistan', 'باكستان', 'male',
    ARRAY['English', 'Urdu'],
    'IGCSE and IB chemistry and biology tutor with past-paper drills.',
    'معلّم كيمياء وأحياء لمساري IGCSE و IB مع تدريبات الأوراق السابقة.',
    '94% A/A* IGCSE Chemistry pass rate', 'نسبة نجاح 94٪ بدرجة A/A* في كيمياء IGCSE',
    10, 819, 839, ARRAY['g9-10', 'g11-12'], 'HR', '#0F4C5C', TRUE, TRUE
  ),
  (
    'layla-haddad', 'Layla Haddad', 'ليلى حداد', 'Jordan', 'الأردن', 'female',
    ARRAY['Arabic', 'English'],
    'IB and IGCSE English and biology tutor for diploma students.',
    'معلّمة لغة إنجليزية وأحياء لمساري IB و IGCSE لطلاب الدبلوم.',
    'IB English A: median grade 6', 'اللغة الإنجليزية IB: الدرجة الوسيطة 6',
    8, 849, 869, ARRAY['g9-10', 'g11-12'], 'LH', '#3D5A40', TRUE, TRUE
  ),
  (
    'yusuf-karim', 'Yusuf Karim', 'يوسف كريم', 'Pakistan', 'باكستان', 'male',
    ARRAY['English', 'Arabic', 'Urdu'],
    'Qudurat quantitative, IGCSE maths, and physics tutor.',
    'معلّم القدرات الكمي ورياضيات وفيزياء IGCSE.',
    'Tahsili science drills with weekly parent reports', 'تدريبات علوم التحصيلي مع تقارير أسبوعية لولي الأمر',
    6, 759, 779, ARRAY['g11-12', 'university'], 'YK', '#0B1F3A', TRUE, TRUE
  ),
  (
    'sarah-mitchell', 'Sarah Mitchell', 'سارة ميتشل', 'United Kingdom', 'المملكة المتحدة', 'female',
    ARRAY['English'],
    'A Level and IGCSE mathematics tutor for exam-season intensives.',
    'معلّمة رياضيات A Level و IGCSE للمراجعات المكثفة في موسم الامتحانات.',
    'A Level Maths: 89% A*–A over 3 exam seasons', 'رياضيات A Level: 89٪ بين A* و A خلال 3 مواسم امتحانات',
    13, 929, 949, ARRAY['g6-8', 'g9-10', 'g11-12'], 'SM', '#1B7A5A', TRUE, TRUE
  ),
  (
    'noura-farouk', 'Noura Farouk', 'نورة فاروق', 'Egypt', 'مصر', 'female',
    ARRAY['Arabic', 'English'],
    'Qudurat verbal, Arabic, and Quran tutor for Saudi exam pathways.',
    'معلّمة القدرات اللفظي والعربية والقرآن لمسارات الامتحانات السعودية.',
    'Qudurat verbal: structured weekly mock reviews', 'القدرات اللفظي: مراجعة أسبوعية منظمة للنماذج',
    7, 729, 749, ARRAY['g9-10', 'g11-12', 'adult'], 'NF', '#8A6A32', TRUE, TRUE
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tutor_curricula (tutor_id, curriculum_id, subjects)
SELECT t.id, c.id, v.subjects
FROM (
  VALUES
    ('ayesha-rahman', 'igcse', ARRAY['maths', 'physics']),
    ('ayesha-rahman', 'ib', ARRAY['maths', 'physics']),
    ('omar-elsayed', 'qudurat', ARRAY['qudurat-quant', 'tahsili', 'maths']),
    ('fatima-hassan', 'quran', ARRAY['quran', 'arabic']),
    ('james-whitaker', 'ib', ARRAY['maths', 'physics', 'chemistry']),
    ('james-whitaker', 'igcse', ARRAY['maths', 'physics', 'chemistry']),
    ('mariam-nasser', 'igcse', ARRAY['english', 'arabic']),
    ('hassan-raza', 'igcse', ARRAY['chemistry', 'biology']),
    ('hassan-raza', 'ib', ARRAY['chemistry', 'biology']),
    ('layla-haddad', 'ib', ARRAY['english', 'biology']),
    ('layla-haddad', 'igcse', ARRAY['english', 'biology']),
    ('yusuf-karim', 'qudurat', ARRAY['qudurat-quant', 'maths', 'physics']),
    ('yusuf-karim', 'igcse', ARRAY['maths', 'physics']),
    ('sarah-mitchell', 'igcse', ARRAY['maths']),
    ('sarah-mitchell', 'ib', ARRAY['maths']),
    ('noura-farouk', 'qudurat', ARRAY['qudurat-verbal', 'arabic']),
    ('noura-farouk', 'quran', ARRAY['quran', 'arabic'])
) AS v(tutor_slug, curriculum_slug, subjects)
JOIN tutors t ON t.slug = v.tutor_slug
JOIN curricula c ON c.slug = v.curriculum_slug
ON CONFLICT (tutor_id, curriculum_id) DO NOTHING;

INSERT INTO packages (
  slug, name_en, name_ar, sessions_per_month, price_aed, price_sar, billing_cycle,
  badge_en, badge_ar, features_en, features_ar, is_featured, sort_order
)
VALUES
  (
    'steady',
    'Steady Progress',
    'تقدّم منتظم',
    8,
    799,
    819,
    'monthly',
    NULL,
    NULL,
    '["Two 1-on-1 sessions each week","Weekly parent progress report","Recorded sessions for revision","Curriculum-aligned homework plan"]'::jsonb,
    '["حصتان فرديتان كل أسبوع","تقرير أسبوعي لتقدّم الطالب لولي الأمر","حصص مسجّلة للمراجعة","خطة واجبات متوافقة مع المنهج"]'::jsonb,
    FALSE,
    1
  ),
  (
    'intensive',
    'Exam Intensive',
    'مكثّف الامتحانات',
    16,
    1499,
    1539,
    'monthly',
    'Most chosen',
    'الأكثر اختياراً',
    '["Four focused sessions each week","Past-paper marking and error log","Priority tutor matching","Parent check-in every week"]'::jsonb,
    '["أربع حصص مركّزة كل أسبوع","تصحيح أوراق سابقة وسجل أخطاء","أولوية في مطابقة المعلّم","متابعة أسبوعية مع ولي الأمر"]'::jsonb,
    TRUE,
    2
  ),
  (
    'bootcamp',
    'Qudurat / IGCSE Mock Bootcamp',
    'معسكر نماذج القدرات / IGCSE',
    NULL,
    1899,
    1949,
    'exam_season',
    NULL,
    NULL,
    '["Timed mocks with examiner-style feedback","Weak-topic sprint plan","Daily WhatsApp study nudges","Family briefing before exam week"]'::jsonb,
    '["نماذج موقوتة مع تغذية راجعة بأسلوب المصحّح","خطة مكثّفة لنقاط الضعف","تذكير يومي بالمذاكرة عبر واتساب","إحاطة للأسرة قبل أسبوع الامتحان"]'::jsonb,
    FALSE,
    3
  )
ON CONFLICT (slug) DO NOTHING;

-- Demo marketplace: one demo parent and three open learning requests so the Marketplace
-- shows listings after SEED_DEMO=1. The demo parent cannot sign in (placeholder hash).
INSERT INTO accounts (email, password_hash, role)
VALUES ('demo.parent@example.invalid', 'demo-account-disabled', 'parent')
ON CONFLICT (email) DO NOTHING;

INSERT INTO learning_requests (owner_id, curriculum, subject, grade, female_only, sessions, budget, currency, first_slot, goal, state)
SELECT a.id, v.curriculum, v.subject, v.grade, v.female_only, v.sessions, v.budget, 'SAR', now() + v.slot_offset, v.goal, 'open'
FROM accounts a
CROSS JOIN (VALUES
  ('igcse', 'maths', 'g9-10', true, 8, 800, interval '7 days', 'exam'),
  ('igcse', 'physics', 'g11-12', false, 12, 1500, interval '10 days', 'exam'),
  ('igcse', 'english', 'g9-10', true, 6, 600, interval '5 days', 'revision')
) AS v(curriculum, subject, grade, female_only, sessions, budget, slot_offset, goal)
WHERE a.email = 'demo.parent@example.invalid'
  AND NOT EXISTS (SELECT 1 FROM learning_requests r WHERE r.owner_id = a.id);
