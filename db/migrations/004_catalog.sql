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
