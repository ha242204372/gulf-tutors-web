import type {GradeId, Tutor} from '../data/tutors'
import type {Question, Text, Topic, Track} from '../data/diagnosticQuestions'

export const SECONDS = 60
export type Outcome = 'right' | 'wrong' | 'skipped'
export type Asked = {topic: Topic; question: Question; choices: (string | Text)[]; right: number}
export type Result = {track: string; grade: GradeId; femaleOnly: boolean; outcomes: Outcome[]; at: number}

/** One question from each topic, with its choices in a mixed order. */
export function draw(track: Track, random: () => number = Math.random): Asked[] {
 return track.topics.map((topic) => {
  const question = topic.questions[Math.floor(random() * topic.questions.length)]
  const order = question.choices.map((choice) => [random(), choice] as const).sort((a, b) => a[0] - b[0]).map(([, choice]) => choice)
  return {topic, question, choices: order, right: order.indexOf(question.choices[0])}
 })
}

/** Out of every question asked. A skipped question counts as not known, so skipping cannot raise the score. */
export const score = (outcomes: Outcome[]) => outcomes.length ? Math.round(100 * outcomes.filter((o) => o === 'right').length / outcomes.length) : 0
export type Band = 'support' | 'developing' | 'ontrack'
export const band = (value: number): Band => value < 50 ? 'support' : value < 75 ? 'developing' : 'ontrack'

/** Topics to look at again: wrong answers first, then skipped ones. */
export function weakTopics(track: Track, outcomes: Outcome[]): Topic[] {
 return (['wrong', 'skipped'] as const).flatMap((o) => track.topics.filter((_, i) => outcomes[i] === o))
}

/** Weeks 1 to 3 share out the weak topics. An empty week is mixed practice. Week 4 is always a timed practice test. */
export function plan(weak: Topic[]): Topic[][] {
 const weeks: Topic[][] = [[], [], []]
 weak.forEach((topic, i) => weeks[i % 3].push(topic))
 return weeks
}

/** Real, published tutors for the track. Samples are never offered. */
export function matchTutors(tutors: Tutor[], track: Track, grade: GradeId, femaleOnly: boolean): Tutor[] {
 return tutors.filter((t) => !t.sample && !t.preview && t.curricula.includes(track.curriculum) && t.subjects.includes(track.subject) && t.grades.includes(grade) && (!femaleOnly || t.gender === 'female')).slice(0, 3)
}

const KEY = 'vz-level-check'
/** The last result stays in this browser only. */
export function keepResult(result: Result) {
 try { localStorage.setItem(KEY, JSON.stringify(result)) } catch { /* Storage is blocked: the result lasts until the page closes. */ }
}
export function lastResult(tracks: Track[]): Result | null {
 try {
  const r = JSON.parse(localStorage.getItem(KEY) || 'null') as Result | null
  const track = tracks.find((x) => x.id === r?.track)
  const sound = !!r && !!track && track.grades.includes(r.grade) && Array.isArray(r.outcomes) && r.outcomes.length === track.topics.length && r.outcomes.every((o) => ['right', 'wrong', 'skipped'].includes(o))
  return sound ? r : null
 } catch { return null }
}
