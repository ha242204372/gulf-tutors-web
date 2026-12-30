// Tests the level check without a browser or a database: the question list, the score, the plan and the tutor match.
import assert from 'node:assert/strict'
import {tracks} from '../src/data/diagnosticQuestions.ts'
import {band, draw, matchTutors, plan, score, weakTopics} from '../src/lib/diagnostic.ts'

const both = (text) => typeof text === 'string' ? text.trim() : text.en.trim() && /[\u0600-\u06ff]/.test(text.ar)
for (const track of tracks) {
 assert.equal(track.topics.length, 5, track.id)
 assert.ok(both(track.name) && track.grades.length)
 assert.equal(new Set(track.topics.map((x) => x.id)).size, 5)
 for (const topic of track.topics) {
  assert.ok(both(topic.name) && topic.questions.length >= 2, topic.id)
  for (const q of topic.questions) {
   assert.ok(both(q.prompt) && q.choices.length === 4 && q.choices.every(both), q.prompt.en)
   assert.equal(new Set(q.choices.map((c) => JSON.stringify(c))).size, 4, 'same choice twice: ' + q.prompt.en)
  }
 }
 for (let i = 0; i < 200; i++) for (const {question, choices, right} of draw(track)) {
  assert.equal(choices[right], question.choices[0]); assert.deepEqual([...choices].sort(), [...question.choices].sort())
 }
}
console.log('PASS every track has five topics, both languages, four different choices and a right answer that survives the mixing')

// Every right answer worked out again here, so a typing slip in the list is caught.
const answers = {
 240: 240 * .85, 'standard form': '5.2 × 10⁻⁴', '5x − 7 = 3x + 9': (9 + 7) / (5 - 3), 'x² − 5x + 6': '(x − 2)(x − 3)', '9 cm and 12': Math.hypot(9, 12) + ' cm', hexagon: (6 - 2) * 180 + '°',
 '(1, 2)': (11 - 2) / (4 - 1), 'y = 2x − 6': 'x = ' + 6 / 2, '4 red balls': '2/5', '4, 7, 9, 12, x': 8 * 5 - 32, '48 × 25': 48 * 25, 'two thirds': 90 * 2 / 3 - 60 / 2,
 'Six workers': 6 * 10 / 4, '30% of': 45 / .3, 'in a row': 72 / 3 + 1, '3, 7, 15': 31 * 2 + 1, perimeter: 6 * 12 + ' cm²', 'ratio 2 to 3': 180 / 9 * 4 + '°', 'five numbers is 14': 14 * 5 - 12 * 4, 'fourth test': 85 * 4 - 240,
}
const questions = tracks.flatMap((x) => x.topics.flatMap((y) => y.questions))
assert.equal(Object.keys(answers).length, questions.length)
for (const [part, value] of Object.entries(answers)) {
 const found = questions.filter((q) => (q.prompt.en + ' ' + (q.math || '')).includes(part))
 assert.equal(found.length, 1, part); assert.equal(found[0].choices[0], String(typeof value === 'number' ? +value.toFixed(6) : value), part)
}
console.log('PASS the right answer of all ' + questions.length + ' questions')

const [maths] = tracks
assert.equal(score(['right', 'skipped', 'skipped', 'skipped', 'skipped']), 20)
assert.deepEqual([[], ['right', 'right', 'right', 'right', 'right']].map(score), [0, 100])
assert.deepEqual([0, 49, 50, 74, 75, 100].map(band), ['support', 'support', 'developing', 'developing', 'ontrack', 'ontrack'])
const weak = weakTopics(maths, ['skipped', 'right', 'wrong', 'right', 'wrong'])
assert.deepEqual(weak.map((x) => x.id), ['geometry', 'data', 'number'])
assert.deepEqual(plan(maths.topics).map((w) => w.length), [2, 2, 1]); assert.deepEqual(plan([]), [[], [], []])
console.log('PASS skipping cannot raise the score, and weak topics fill the plan')

const tutor = (id, more) => ({id, curricula: ['igcse'], subjects: ['maths'], grades: ['g9-10'], gender: 'male', ...more})
const list = [tutor('sample', {sample: true}), tutor('preview', {preview: true}), tutor('a'), tutor('b', {gender: 'female'}), tutor('c', {grades: ['adult']}), tutor('d', {subjects: ['physics']}), tutor('e'), tutor('f')]
assert.deepEqual(matchTutors(list, maths, 'g9-10', false).map((t) => t.id), ['a', 'b', 'e'])
assert.deepEqual(matchTutors(list, maths, 'g9-10', true).map((t) => t.id), ['b'])
console.log('PASS only real tutors of the right subject and grade are matched, at most three, and the female filter holds')
