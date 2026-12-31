// Picks the questions for a learner's test using two small, explainable models.
//
// 1. Relevance model (TF-IDF + cosine similarity, in two stages)
//    Stage 1 finds the relevant COURSES: the course recommender (recommender.js)
//    scores how close each course is to the learner's current course, or to the
//    words of a custom goal such as "Cybersecurity".
//    Stage 2 finds the relevant QUESTIONS inside those courses: every question
//    in questionDataset.js is a weighted bag of words (text, answer, explanation,
//    step, course) compared with the learner's course the same way.
//    That is how a Flask learner also gets a REST or Python question, and how
//    a custom roadmap finds questions without any manual setup.
//
// 2. Learner model (from past attempts, saved on this device)
//    Each question gets a "needs practice" weight: missed last time = high,
//    never seen = medium, answered correctly = low. On a retake, missed
//    questions are chosen first and put early.
//
// Final order is easy to hard, so the test builds confidence and then stretches.

import { tokenize, recommendSkills, searchSkills } from './recommender'
import { questionDataset, DIFFICULTIES } from './questionDataset'
import { skillCourses } from './skillCatalog'

// A related course must score at least this to lend questions (0-1).
const RELATED_COURSE_MIN = 0.3
// A custom goal must match a course at least this well (0-1).
const CUSTOM_COURSE_MIN = 0.35
// Question-level similarity is small in absolute terms; this scales it to 0-1.
const SIM_SCALE = 0.15

const courseByNumber = new Map(skillCourses.map((course) => [course.number, course]))

// ---------- TF-IDF index (built once) ----------

let cachedIndex = null

function toCounts(parts) {
  const counts = new Map()
  for (const [text, weight] of parts) {
    for (const token of tokenize(text)) {
      counts.set(token, (counts.get(token) || 0) + weight)
    }
  }
  return counts
}

function getIndex() {
  if (cachedIndex) return cachedIndex

  const docs = questionDataset.map((row) => {
    const course = courseByNumber.get(row.course)
    return {
      row,
      counts: toCounts([
        [row.text, 3],
        [row.correct, 2],
        [row.explanation, 1],
        [row.stepTitle, 2],
        [row.courseTitle, 2],
        [(course?.keywords || []).join(' '), 1],
      ]),
    }
  })

  const df = new Map()
  for (const doc of docs) for (const term of doc.counts.keys()) df.set(term, (df.get(term) || 0) + 1)

  const n = docs.length
  const idf = new Map([...df].map(([term, count]) => [term, Math.log((n + 1) / (count + 1)) + 1]))
  const fallback = Math.log(n + 1) + 1

  const vectorOf = (counts) => {
    const vector = new Map()
    let norm = 0
    for (const [term, count] of counts) {
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? fallback)
      vector.set(term, weight)
      norm += weight * weight
    }
    norm = Math.sqrt(norm) || 1
    for (const [term, weight] of vector) vector.set(term, weight / norm)
    return vector
  }

  for (const doc of docs) doc.vector = vectorOf(doc.counts)
  cachedIndex = { docs, vectorOf }
  return cachedIndex
}

function cosine(a, b) {
  const [small, large] = a.size < b.size ? [a, b] : [b, a]
  let dot = 0
  for (const [term, weight] of small) {
    const other = large.get(term)
    if (other) dot += weight * other
  }
  return dot
}

// Similarity of every question to a piece of text, as Map(id -> 0..1).
export function relevanceTo(text) {
  const { docs, vectorOf } = getIndex()
  const query = vectorOf(toCounts([[text, 1]]))
  return new Map(docs.map((doc) => [doc.row.id, cosine(query, doc.vector)]))
}

// ---------- Learner model ----------

// results: attempts as saved by TestPage, newest last. Each attempt may carry
// `results: [{ id, correct }]`. Returns Map(id -> { seen, right, lastWrong }).
export function learnerStats(history = []) {
  const stats = new Map()
  for (const attempt of history) {
    for (const item of attempt.results || []) {
      const entry = stats.get(item.id) || { seen: 0, right: 0, lastWrong: false }
      entry.seen += 1
      entry.right += item.correct ? 1 : 0
      entry.lastWrong = !item.correct
      stats.set(item.id, entry)
    }
  }
  return stats
}

function needOf(id, stats) {
  const entry = stats.get(id)
  if (!entry) return 0.5 // never seen
  if (entry.lastWrong) return 1 // missed last time
  return entry.right >= 2 ? 0.1 : 0.25 // answered correctly
}

// ---------- Selection ----------

function toQuestion(row, source, extra = {}) {
  return {
    id: row.id,
    text: row.text,
    options: [row.correct, ...row.wrong],
    explanation: row.explanation,
    difficulty: row.difficulty,
    step: row.step,
    stepTitle: row.stepTitle,
    courseTitle: row.courseTitle,
    course: row.course,
    source, // 'course' | 'related'
    ...extra,
  }
}

function shuffled(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// Final order: easy -> medium -> hard, and within a level the questions the
// learner needs most come first.
function orderQuestions(questions, stats) {
  return shuffled(questions).sort((a, b) => {
    const level = DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty)
    if (level !== 0) return level
    return needOf(b.id, stats) - needOf(a.id, stats)
  })
}

function finish(rows, source, stats, meta) {
  const questions = orderQuestions(
    rows.map((row) => {
      const q = toQuestion(row, source(row))
      const options = shuffled(q.options)
      return { ...q, answerIndex: options.indexOf(row.correct), options }
    }),
    stats
  )
  return { questions, ...meta }
}

// A built-in course. All of the course's own questions are used, plus a few
// related ones from other courses, picked by the two-stage model.
//   courseNumber  the course's number in skillCatalog
export function selectForCourse({ courseNumber, history = [], relatedCount = 3 }) {
  const course = courseByNumber.get(courseNumber)
  if (!course) return null

  const stats = learnerStats(history)
  const own = questionDataset.filter((row) => row.course === courseNumber)

  // Stage 1: which other courses are closest to this one?
  const closeCourses = new Map(
    recommendSkills({ title: course.title, skill: course }, skillCourses, 4)
      .filter((item) => item.score >= RELATED_COURSE_MIN)
      .map((item) => [item.skill.number, item.score])
  )

  // Stage 2: which of their questions fit best?
  const context = [
    course.title,
    course.title,
    ...(course.keywords || []),
    ...course.milestones.flatMap((m) => [m.title, ...(m.topics || [])]),
  ].join(' ')
  const similarity = relevanceTo(context)

  const ranked = questionDataset
    .filter((row) => closeCourses.has(row.course))
    .map((row) => ({
      row,
      score:
        0.6 * closeCourses.get(row.course) +
        0.4 * Math.min(1, (similarity.get(row.id) || 0) / SIM_SCALE) +
        0.1 * needOf(row.id, stats),
    }))
    .sort((a, b) => b.score - a.score)

  // At most 2 related questions from any one other course.
  const perCourse = new Map()
  const related = []
  for (const item of ranked) {
    const used = perCourse.get(item.row.course) || 0
    if (used >= 2) continue
    perCourse.set(item.row.course, used + 1)
    related.push(item.row)
    if (related.length === relatedCount) break
  }

  return finish([...own, ...related], (row) => (row.course === courseNumber ? 'course' : 'related'), stats, {
    courseTitle: course.title,
    ownCount: own.length,
    relatedCount: related.length,
    relatedTitles: [...new Set(related.map((row) => row.courseTitle))],
  })
}

// A custom roadmap that is not a built-in course. Finds the closest courses
// to the goal, then the best questions inside them. Returns null when the
// dataset has too little on the subject, so the caller can fall back to
// another source of questions.
export function selectForText({ text, history = [], total = 15, minimum = 12 }) {
  const stats = learnerStats(history)

  // A course only counts when a whole word of the goal appears in its title or
  // keywords. This stops near-misses, such as "Java" matching "JavaScript".
  // Generic words (programming, web, data) are ignored when the goal has a more
  // specific word, so "Java programming" cannot match on "programming" alone.
  const generic = new Set(tokenize('programming web data'))
  const allWords = new Set(tokenize(text))
  const specific = new Set([...allWords].filter((word) => !generic.has(word)))
  const goalWords = specific.size > 0 ? specific : allWords
  const sharesAWord = (skill) =>
    tokenize([skill.title, ...(skill.keywords || [])].join(' ')).some((word) => goalWords.has(word))

  const courses = new Map(
    searchSkills(text, skillCourses)
      .filter((hit) => hit.score >= CUSTOM_COURSE_MIN && sharesAWord(hit.skill))
      .slice(0, 3)
      .map((hit) => [hit.skill.number, hit.score])
  )
  if (courses.size === 0) return null

  const similarity = relevanceTo(text)
  const ranked = questionDataset
    .filter((row) => courses.has(row.course))
    .map((row) => ({
      row,
      score:
        0.6 * courses.get(row.course) +
        0.4 * Math.min(1, (similarity.get(row.id) || 0) / SIM_SCALE) +
        0.1 * needOf(row.id, stats),
    }))
    .sort((a, b) => b.score - a.score)

  // Spread the picks evenly across the matching courses, so a goal that
  // matches three courses is not dominated by the first.
  const cap = Math.ceil(total / courses.size)
  const perCourse = new Map()
  const picked = []
  for (const item of ranked) {
    const used = perCourse.get(item.row.course) || 0
    if (used >= cap) continue
    perCourse.set(item.row.course, used + 1)
    picked.push(item.row)
    if (picked.length === total) break
  }

  if (picked.length < minimum) return null

  const titles = [...new Set(picked.map((row) => row.courseTitle))]
  return finish(picked, () => 'related', stats, {
    courseTitle: titles[0],
    ownCount: 0,
    relatedCount: picked.length,
    relatedTitles: titles,
  })
}