import {useEffect, useMemo, useRef, useState} from 'react'
import {CalendarCheck, Check, Clock, Minus, X} from 'lucide-react'
import {useApp} from '../context/AppContext'
import type {Language} from '../config/brand'
import {tracks, type Text, type Track} from '../data/diagnosticQuestions'
import type {GradeId, Tutor} from '../data/tutors'
import {messages} from '../i18n/messages'
import {fetchApiTutors} from '../lib/api'
import {band, draw, keepResult, lastResult, matchTutors, plan, score, SECONDS, weakTopics, type Asked, type Outcome, type Result} from '../lib/diagnostic'
import {formatMoney} from '../lib/format'
import {mapApiTutor} from '../lib/mapTutor'
import {shareUrl} from '../lib/whatsapp'
import {AssessmentModal} from './AssessmentModal'
import {WeeklyExample} from './WeeklyReport'
import './diagnostic.css'

type Asking = Language | 'both'
type Setup = {track: Track; grade: GradeId; asking: Asking; femaleOnly: boolean}

/** The five-minute level check: choose a track, five timed questions, a result. No account and nothing sent to the server. */
export function Diagnostic() {
 const {language, t, finder} = useApp(), c = t.check
 const [asked, ask] = useState<Asked[] | null>(null)
 const [result, show] = useState<Result | null>(null)
 const [previous] = useState(() => lastResult(tracks))
 const [setup, set] = useState<Setup>(() => {
  const track = tracks.find((x) => x.curriculum === new URLSearchParams(location.search).get('track')) ?? tracks[language === 'ar' ? 1 : 0]
  return {track, grade: track.grades[0], asking: language, femaleOnly: finder.femaleOnly}
 })
 const top = useRef<HTMLDivElement>(null)
 const step = result ? 'result' : asked ? 'quiz' : 'start'
 const first = useRef(true)
 // Each step starts at its top, also for a screen reader.
 useEffect(() => {
  if (first.current) { first.current = false; return }
  window.scrollTo({top: 0, behavior: 'instant'})
  // A question takes the focus itself.
  if (step !== 'quiz') top.current?.focus({preventScroll: true})
 }, [step])

 function finish(outcomes: Outcome[]) {
  const next: Result = {track: setup.track.id, grade: setup.grade, femaleOnly: setup.femaleOnly, outcomes, at: Date.now()}
  keepResult(next)
  show(next)
 }
 return <main className="lc" ref={top} tabIndex={-1}>
  {step === 'start' && <Start setup={setup} set={set} begin={() => ask(draw(setup.track))} previous={previous} open={() => show(previous)} />}
  {step === 'quiz' && <Quiz key={setup.track.id} asked={asked!} setup={setup} finish={finish} />}
  {step === 'result' && <Outcomes result={result!} again={() => { show(null); ask(null) }} />}
  {step === 'start' && <p className="lc-small">{c.note}</p>}
 </main>
}

function Start({setup, set, begin, previous, open}: {setup: Setup; set: (next: Setup) => void; begin: () => void; previous: Result | null; open: () => void}) {
 const {language, t} = useApp(), c = t.check
 const pill = (name: string, checked: boolean, choose: () => void, label: string, lang?: string) => <label key={label} className="lc-pill"><input type="radio" name={name} checked={checked} onChange={choose} /><span lang={lang}>{label}</span></label>
 return <>
  <h1>{c.title}</h1>
  <p className="lc-lead">{c.lead}</p>
  <form className="lc-card" onSubmit={(e) => { e.preventDefault(); begin() }}>
   <fieldset><legend>{c.track}</legend><div className="lc-pills">{tracks.map((x) => pill('track', setup.track.id === x.id, () => set({...setup, track: x, grade: x.grades.includes(setup.grade) ? setup.grade : x.grades[0]}), x.name[language]))}</div></fieldset>
   <fieldset><legend>{t.finder.grade}</legend><div className="lc-pills">{setup.track.grades.map((g) => pill('grade', setup.grade === g, () => set({...setup, grade: g}), t.grades[g]))}</div></fieldset>
   <fieldset><legend>{c.asking}</legend><div className="lc-pills">
    {pill('asking', setup.asking === 'en', () => set({...setup, asking: 'en'}), 'English', 'en')}{pill('asking', setup.asking === 'ar', () => set({...setup, asking: 'ar'}), 'العربية', 'ar')}{pill('asking', setup.asking === 'both', () => set({...setup, asking: 'both'}), c.both)}
   </div></fieldset>
   <label className="lc-tick"><input type="checkbox" checked={setup.femaleOnly} onChange={(e) => set({...setup, femaleOnly: e.target.checked})} />{t.finder.femaleOnly}</label>
   <button className="lc-main" type="submit">{c.start}</button>
  </form>
  {previous && <button type="button" className="lc-link" onClick={open}>{c.last}</button>}
 </>
}

function Words({text, asking}: {text: string | Text; asking: Asking}) {
 if (typeof text === 'string') return <bdi dir="ltr">{text}</bdi>
 return <>{(asking === 'both' ? ['ar', 'en'] as const : [asking]).map((l) => <span key={l} lang={l} dir={l === 'ar' ? 'rtl' : 'ltr'}>{text[l]}</span>)}</>
}

function Quiz({asked, setup, finish}: {asked: Asked[]; setup: Setup; finish: (outcomes: Outcome[]) => void}) {
 const {language, t} = useApp(), c = t.check
 const [outcomes, record] = useState<Outcome[]>([])
 const [picked, pick] = useState<number | null>(null)
 const [left, count] = useState(SECONDS)
 const at = outcomes.length, now = asked[at]
 const heading = useRef<HTMLHeadingElement>(null)
 const answer = (skipped = false) => {
  const next: Outcome[] = [...outcomes, skipped || picked === null ? 'skipped' : picked === now.right ? 'right' : 'wrong']
  pick(null)
  if (next.length === asked.length) return finish(next)
  count(SECONDS)
  record(next)
 }
 // A chosen answer still counts when the time runs out.
 const expire = useRef(answer)
 expire.current = answer
 useEffect(() => {
  heading.current?.focus({preventScroll: true})
  const end = Date.now() + SECONDS * 1000
  const timer = setInterval(() => {
   const rest = Math.max(0, Math.ceil((end - Date.now()) / 1000))
   count(rest)
   if (!rest) { clearInterval(timer); expire.current() }
  }, 250)
  return () => clearInterval(timer)
 }, [at])
 const number = (n: number) => language === 'ar' ? n.toLocaleString('ar-EG') : String(n)
 return <>
  <div className="lc-top"><b>{c.question.replace('{n}', number(at + 1)).replace('{of}', number(asked.length))}</b><span className={left <= 10 ? 'is-low' : undefined}><Clock size={18} aria-hidden="true" />{c.seconds.replace('{n}', number(left))}</span></div>
  <progress className="lc-progress" max={asked.length} value={at + 1} aria-label={c.progress} />
  <p className="sr-only" role="status">{left === 10 ? c.low : ''}</p>
  <form className="lc-card" onSubmit={(e) => { e.preventDefault(); if (picked !== null) answer() }}>
   <h1 className="lc-question" ref={heading} tabIndex={-1}><Words text={now.question.prompt} asking={setup.asking} />{now.question.math && <bdi className="lc-math" dir="ltr">{now.question.math}</bdi>}</h1>
   <div className="lc-choices" role="radiogroup" aria-label={c.answers}>{now.choices.map((choice, i) => <label key={at + '-' + i}><input type="radio" name="answer" checked={picked === i} onChange={() => pick(i)} /><Words text={choice} asking={setup.asking} /></label>)}</div>
   <div className="lc-row"><button className="lc-main" type="submit" disabled={picked === null}>{at + 1 === asked.length ? c.finish : c.next}</button><button className="lc-second" type="button" onClick={() => answer(true)}>{c.skip}</button></div>
  </form>
 </>
}

/** The result as plain lines, for WhatsApp and for the notes of an assessment request. */
function resultText(result: Result, track: Track, language: Language) {
 const m = messages[language], c = m.check, value = score(result.outcomes), weak = weakTopics(track, result.outcomes)
 return [`${c.shareTitle}: ${track.name[language]}`, `${m.grades[result.grade]}`, `${c.score}: ${value}/100${language === 'ar' ? '،' : ','} ${c.bands[band(value)]}`, weak.length ? `${c.again}: ${weak.map((x) => x.name[language]).join(language === 'ar' ? '، ' : ', ')}` : '', c.label].filter(Boolean).join('\n')
}

function Outcomes({result, again}: {result: Result; again: () => void}) {
 const {language, currency, t} = useApp(), c = t.check
 const track = tracks.find((x) => x.id === result.track)!
 const value = score(result.outcomes), level = band(value), weak = weakTopics(track, result.outcomes)
 const [tutors, load] = useState<Tutor[] | null>(null)
 const [booking, book] = useState<{tutor: Tutor | null} | null>(null)
 useEffect(() => {
  let alive = true
  void fetchApiTutors().then((rows) => { if (alive) load(matchTutors((rows ?? []).map(mapApiTutor), track, result.grade, result.femaleOnly)) })
  return () => { alive = false }
 }, [result])
 const other: Language = language === 'ar' ? 'en' : 'ar'
 const share = shareUrl([resultText(result, track, language), resultText(result, track, other), location.origin + '/level-check'].join('\n\n'))
 // The same object on every draw, so the open form is not cleared.
 const prefill = useMemo(() => ({curriculum: track.curriculum, grade: result.grade, femaleOnly: result.femaleOnly, text: resultText(result, track, language)}), [result, language])
 const digits = language === 'ar' ? value.toLocaleString('ar-EG') : String(value)
 return <>
  <h1>{c.resultTitle}</h1>
  <p className="lc-lead">{track.name[language]} · {t.grades[result.grade]}</p>
  <section className={'lc-card lc-score is-' + level}>
   <p><strong>{digits}</strong><span>/ {language === 'ar' ? '١٠٠' : '100'}</span></p>
   <div><b>{c.bands[level]}</b><small>{c.label}</small></div>
  </section>

  <h2>{c.topics}</h2>
  <ul className="lc-topics">{track.topics.map((topic, i) => {
   const o = result.outcomes[i], Icon = o === 'right' ? Check : o === 'wrong' ? X : Minus
   return <li key={topic.id} className={'is-' + o}><div><b>{topic.name[language]}</b><span><Icon size={16} aria-hidden="true" />{c.outcomes[o]}</span></div></li>
  })}</ul>
  <p className="lc-small">{c.oneEach}</p>

  <h2>{c.planTitle}</h2>
  <ol className="lc-plan">{[...plan(weak).map((topics) => topics.length ? topics.map((x) => x.name[language]).join(language === 'ar' ? '، ' : ', ') : weak.length ? c.mixed : c.harder), c.test].map((text, i) => <li key={i}><b>{c.week.replace('{n}', language === 'ar' ? (i + 1).toLocaleString('ar-EG') : String(i + 1))}</b>{text}</li>)}</ol>

  <h2>{c.nextTitle}</h2>
  {tutors && tutors.length > 0 ? <ul className="lc-tutors">{tutors.map((tutor) => <li key={tutor.id} className="lc-card">
   <em>{c.matched}</em><b>{tutor.name[language]}</b><small>{tutor.origin[language]} · {tutor.languages[language]}</small>
   <span>{t.tutors.from} {formatMoney(currency === 'SAR' ? tutor.monthlyFromSar : tutor.monthlyFromAed, currency, language)}</span>
   <button type="button" className="lc-main" onClick={() => book({tutor})}><CalendarCheck size={18} aria-hidden="true" />{c.bookTutor}</button>
   <a className="lc-link" href={'/tutors/' + tutor.id}>{c.profile}</a>
  </li>)}</ul> : tutors && <div className="lc-card"><p>{result.femaleOnly ? c.noneFemale : c.none}</p><button type="button" className="lc-main" onClick={() => book({tutor: null})}><CalendarCheck size={18} aria-hidden="true" />{t.tutors.book}</button></div>}
  <div className="lc-row"><a className="lc-second" href={share} target="_blank" rel="noreferrer">{c.share}</a><button type="button" className="lc-second" onClick={again}>{c.retry}</button></div>
  <p className="lc-small">{c.kept}</p>

  <h2>{t.trust.reportTitle}</h2>
  <p className="lc-lead">{c.reportNote}</p>
  <WeeklyExample full />
  <AssessmentModal open={!!booking} tutor={booking?.tutor ?? null} check={prefill} onClose={() => book(null)} />
 </>
}

/** The way in from the home page and from the exam pages. */
export function CheckTeaser() {
 const {t, language} = useApp(), c = t.check
 return <section data-reveal id="check" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-16 sm:px-6">
  <div className="lc-teaser">
   <div><h2>{c.teaser}</h2><p>{c.teaserBody}</p></div>
   <div className="lc-row">{tracks.map((x) => <a key={x.id} className="lc-second" href={'/level-check?track=' + x.curriculum}>{x.name[language]}</a>)}</div>
  </div>
 </section>
}
