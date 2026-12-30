import type {CurriculumId, GradeId, SubjectId} from './tutors'

export type Text = {en: string; ar: string}
/** The first choice is the right one. The page mixes the order. `math` is shown left to right in both languages. */
export type Question = {prompt: Text; math?: string; choices: [string | Text, ...(string | Text)[]]}
export type Topic = {id: string; name: Text; questions: Question[]}
export type Track = {id: string; name: Text; curriculum: CurriculumId; subject: SubjectId; grades: GradeId[]; topics: Topic[]}

// Our own questions, not taken from past papers or other sites. A check asks one question from each topic.
// To add a track: five topics, two or more questions each. `npm run check-test` checks the shape.
export const tracks: Track[] = [
 {
  id: 'igcse-maths', name: {en: 'IGCSE Maths', ar: 'رياضيات IGCSE'}, curriculum: 'igcse', subject: 'maths', grades: ['g9-10', 'g11-12'],
  topics: [
   {id: 'number', name: {en: 'Number and percentages', ar: 'الأعداد والنسب المئوية'}, questions: [
    {prompt: {en: 'A jacket costs 240 riyals. The price is cut by 15%. What is the new price in riyals?', ar: 'سعر سترة 240 ريالاً، ثم خُفِّض السعر بنسبة 15%. كم السعر الجديد بالريال؟'}, choices: ['204', '225', '36', '276']},
    {prompt: {en: 'Write this number in standard form.', ar: 'اكتب هذا العدد بالصيغة العلمية.'}, math: '0.00052', choices: ['5.2 × 10⁻⁴', '5.2 × 10⁻³', '5.2 × 10⁻⁵', '5.2 × 10⁴']},
   ]},
   {id: 'algebra', name: {en: 'Algebra', ar: 'الجبر'}, questions: [
    {prompt: {en: 'Solve for x.', ar: 'أوجد قيمة x.'}, math: '5x − 7 = 3x + 9', choices: ['8', '1', '2', '4']},
    {prompt: {en: 'Factorise.', ar: 'حلّل إلى عوامل.'}, math: 'x² − 5x + 6', choices: ['(x − 2)(x − 3)', '(x + 2)(x + 3)', '(x − 1)(x − 6)', '(x + 1)(x − 6)']},
   ]},
   {id: 'geometry', name: {en: 'Geometry', ar: 'الهندسة'}, questions: [
    {prompt: {en: 'The two shorter sides of a right-angled triangle are 9 cm and 12 cm. How long is the longest side?', ar: 'طولا ضلعي القائمة في مثلث قائم الزاوية 9 سم و12 سم. كم طول الوتر؟'}, choices: ['15 cm', '21 cm', '10.5 cm', '108 cm']},
    {prompt: {en: 'What is the sum of the interior angles of a hexagon?', ar: 'كم مجموع الزوايا الداخلية للشكل السداسي؟'}, choices: ['720°', '360°', '540°', '1080°']},
   ]},
   {id: 'graphs', name: {en: 'Graphs', ar: 'التمثيل البياني'}, questions: [
    {prompt: {en: 'What is the gradient of the line through these two points?', ar: 'ما ميل المستقيم المار بهاتين النقطتين؟'}, math: '(1, 2)   (4, 11)', choices: ['3', '1/3', '9', '13/5']},
    {prompt: {en: 'Where does this line cross the x-axis?', ar: 'عند أي قيمة يقطع هذا المستقيم محور x؟'}, math: 'y = 2x − 6', choices: ['x = 3', 'x = −6', 'x = −3', 'x = 6']},
   ]},
   {id: 'data', name: {en: 'Averages and probability', ar: 'المتوسط والاحتمالات'}, questions: [
    {prompt: {en: 'A bag has 4 red balls and 6 blue balls. One ball is taken at random. What is the probability that it is red?', ar: 'في كيس 4 كرات حمراء و6 كرات زرقاء. سُحبت كرة عشوائياً. ما احتمال أن تكون حمراء؟'}, choices: ['2/5', '2/3', '3/5', '1/4']},
    {prompt: {en: 'The mean of these five numbers is 8. What is x?', ar: 'المتوسط الحسابي لهذه الأعداد الخمسة هو 8. كم قيمة x؟'}, math: '4, 7, 9, 12, x', choices: ['8', '10', '6', '32']},
   ]},
  ],
 },
 {
  id: 'qudurat-quant', name: {en: 'Qudurat Quantitative', ar: 'القدرات: القسم الكمي'}, curriculum: 'qudurat', subject: 'qudurat-quant', grades: ['g11-12', 'university'],
  topics: [
   {id: 'arithmetic', name: {en: 'Arithmetic', ar: 'الحساب'}, questions: [
    {prompt: {en: 'What is the value of this product?', ar: 'ما ناتج الضرب؟'}, math: '48 × 25', choices: ['1200', '1000', '1250', '960']},
    {prompt: {en: 'What is two thirds of 90, minus half of 60?', ar: 'ما ناتج ثلثي 90 مطروحاً منه نصف 60؟'}, choices: ['30', '60', '15', '45']},
   ]},
   {id: 'ratio', name: {en: 'Ratio and percentages', ar: 'النسبة والتناسب'}, questions: [
    {prompt: {en: 'Six workers finish a job in 10 days. At the same speed, how many days do four workers need?', ar: 'ينجز 6 عمال عملاً في 10 أيام. بالسرعة نفسها، كم يوماً يحتاج 4 عمال؟'}, choices: ['15', '12', '8', '20']},
    {prompt: {en: '30% of a number is 45. What is the number?', ar: 'إذا كان 30% من عدد يساوي 45، فما العدد؟'}, choices: ['150', '135', '75', '13.5']},
   ]},
   {id: 'patterns', name: {en: 'Algebra and patterns', ar: 'الجبر والأنماط'}, questions: [
    {prompt: {en: 'Three whole numbers in a row add up to 72. What is the largest one?', ar: 'مجموع ثلاثة أعداد صحيحة متتالية 72. ما أكبرها؟'}, choices: ['25', '24', '23', '26']},
    {prompt: {en: 'What is the next number in the pattern?', ar: 'ما العدد التالي في النمط؟'}, math: '3, 7, 15, 31, …', choices: ['63', '47', '62', '55']},
   ]},
   {id: 'shapes', name: {en: 'Geometry', ar: 'الهندسة'}, questions: [
    {prompt: {en: 'A rectangle has a perimeter of 36 cm. Its length is twice its width. What is its area?', ar: 'محيط مستطيل 36 سم، وطوله ضعف عرضه. كم مساحته؟'}, choices: ['72 cm²', '36 cm²', '108 cm²', '144 cm²']},
    {prompt: {en: 'The angles of a triangle are in the ratio 2 to 3 to 4. What is the largest angle?', ar: 'زوايا مثلث بنسبة 2 إلى 3 إلى 4. كم قياس أكبر زاوية؟'}, choices: ['80°', '60°', '40°', '90°']},
   ]},
   {id: 'averages', name: {en: 'Averages', ar: 'المتوسط الحسابي'}, questions: [
    {prompt: {en: 'The average of five numbers is 14. One number is removed, and the average of the other four is 12. Which number was removed?', ar: 'متوسط خمسة أعداد 14. حُذف عدد منها فأصبح متوسط الأربعة الباقية 12. ما العدد المحذوف؟'}, choices: ['22', '2', '26', '16']},
    {prompt: {en: 'A student scores 70, 80 and 90 in three tests. What score in the fourth test gives an average of 85?', ar: 'حصل طالب على 70 و80 و90 في ثلاثة اختبارات. كم يحتاج في الرابع ليصبح متوسطه 85؟'}, choices: ['100', '85', '95', '90']},
   ]},
  ],
 },
]
