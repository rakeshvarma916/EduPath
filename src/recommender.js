// A small, dependency-free recommender for the Explore skills page.
//
// How it works
//  1. Every course in skillCatalog.js is turned into a weighted text document
//     (title and keywords count most, then topics and description).
//  2. TF-IDF turns each document into a vector, so rare, meaningful words
//     ("pandas") count for more than common ones ("build").
//  3. Cosine similarity compares the learner's current course (or a search
//     query) with every course.
//  4. Recommendations add learning-path signals on top: is this the natural
//     next step, same track, right level, still popular for beginners.
//  5. Search blends typo-tolerant keyword matching with the same similarity
//     score, so "pyhton", "ml" and "web design" all find the right courses.
//
// It runs in the browser, needs no training step and no server.

import { LEVEL_ORDER } from './skillCatalog'

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'the', 'of', 'to', 'in', 'on', 'for', 'with', 'your', 'you',
  'is', 'are', 'learn', 'learning', 'course', 'basics', 'basic', 'build',
  'building', 'how', 'what', 'want', 'about', 'using', 'use', 'my', 'i', 'me',
  'skill', 'skills', 'tutorial', 'introduction', 'intro', 'essentials',
  'development', 'developer', 'develop',
])

// Words people type that should match the same thing.
const SYNONYMS = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  reactjs: 'react',
  ml: 'machine learning',
  ai: 'machine learning',
  db: 'database',
  dbs: 'database',
  postgres: 'sql',
  postgresql: 'sql',
  mysql: 'sql',
  a11y: 'accessibility',
  ux: 'accessibility',
  cli: 'command line',
  terminal: 'command line',
  bash: 'command line',
  stats: 'data analysis',
  analytics: 'data analysis',
  hosting: 'deploy',
  publish: 'deploy',
  coding: 'programming',
  webdev: 'frontend',
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/front[\s-]?end/g, 'frontend')
    .replace(/back[\s-]?end/g, 'backend')
    .replace(/ci\/cd/g, 'cicd')
    .replace(/[^a-z0-9+#\s]/g, ' ')
}

function stem(word) {
  if (word.length <= 4) return word
  return word
    .replace(/ies$/, 'y')
    .replace(/(ing|ed|es|s)$/, '')
}

export function tokenize(text) {
  const out = []
  for (const raw of normalize(text).split(/\s+/)) {
    if (!raw) continue
    const expanded = SYNONYMS[raw] ? SYNONYMS[raw].split(' ') : [raw]
    for (const word of expanded) {
      if (STOP_WORDS.has(word) || word.length < 2) continue
      out.push(stem(word))
    }
  }
  return out
}

// Levenshtein distance, stopping early once it exceeds `max`.
function editDistance(a, b, max = 1) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i]
    let best = row[0]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
      best = Math.min(best, row[j])
    }
    if (best > max) return max + 1
    prev = row
  }
  return prev[b.length]
}

// True when two words differ by one typo: a wrong, missing or extra letter,
// or two neighbouring letters swapped ("pyhton" -> "python").
function isTypo(a, b) {
  if (editDistance(a, b, 1) <= 1) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length - 1; i += 1) {
    if (a[i] !== b[i]) {
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
    }
  }
  return false
}

// ---------- Index ----------

const FIELD_WEIGHTS = { title: 5, keywords: 4, track: 2, topics: 2, description: 1 }
const indexCache = new WeakMap()

function fieldTokens(skill) {
  return {
    title: new Set(tokenize(skill.title)),
    keywords: new Set(tokenize((skill.keywords || []).join(' '))),
    track: new Set(tokenize(skill.track)),
    topics: new Set(
      tokenize(
        (skill.milestones || [])
          .flatMap((item) => [item.title, ...(item.topics || [])])
          .join(' ')
      )
    ),
    description: new Set(tokenize(skill.description)),
  }
}

function weightedTerms(fields) {
  const counts = new Map()
  for (const [field, tokens] of Object.entries(fields)) {
    for (const token of tokens) {
      counts.set(token, (counts.get(token) || 0) + FIELD_WEIGHTS[field])
    }
  }
  return counts
}

function toVector(counts, idf, fallbackIdf) {
  const vector = new Map()
  let norm = 0
  for (const [term, count] of counts) {
    const weight = (1 + Math.log(count)) * (idf.get(term) ?? fallbackIdf)
    vector.set(term, weight)
    norm += weight * weight
  }
  norm = Math.sqrt(norm) || 1
  for (const [term, weight] of vector) vector.set(term, weight / norm)
  return vector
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

function getIndex(catalog) {
  const cached = indexCache.get(catalog)
  if (cached) return cached

  const docs = catalog.map((skill) => {
    const fields = fieldTokens(skill)
    return { skill, fields, counts: weightedTerms(fields) }
  })

  const df = new Map()
  for (const doc of docs) {
    for (const term of doc.counts.keys()) df.set(term, (df.get(term) || 0) + 1)
  }

  const total = docs.length
  const idf = new Map()
  for (const [term, count] of df) {
    idf.set(term, Math.log((total + 1) / (count + 1)) + 1)
  }
  const fallbackIdf = Math.log(total + 1) + 1

  for (const doc of docs) doc.vector = toVector(doc.counts, idf, fallbackIdf)

  const index = { docs, idf, fallbackIdf }
  indexCache.set(catalog, index)
  return index
}

function textVector(text, index) {
  const counts = new Map()
  for (const token of tokenize(text)) counts.set(token, (counts.get(token) || 0) + 1)
  return { counts, vector: toVector(counts, index.idf, index.fallbackIdf) }
}

// ---------- Search ----------

// Best weight at which one query word matches a course, with the field name.
function matchToken(token, fields) {
  let best = { weight: 0, field: null }

  for (const [field, tokens] of Object.entries(fields)) {
    const base = FIELD_WEIGHTS[field]
    for (const word of tokens) {
      let weight = 0
      if (word === token) weight = base
      else if (token.length >= 3 && word.startsWith(token)) weight = base * 0.7
      else if (token.length >= 5 && word.length >= 5 && isTypo(word, token)) {
        weight = base * 0.55
      }
      if (weight > best.weight) best = { weight, field }
    }
  }
  return best
}

const FIELD_LABELS = {
  title: 'title',
  keywords: 'related terms',
  track: 'track',
  topics: 'topics covered',
  description: 'description',
}

// Returns [{ skill, score (0-1), matchedIn: ['title', ...] }], best first.
export function searchSkills(query, catalog) {
  const tokens = [...new Set(tokenize(query))]
  if (tokens.length === 0) return []

  const index = getIndex(catalog)
  const queryVector = textVector(query, index).vector
  const results = []

  for (const doc of index.docs) {
    let lexical = 0
    let hits = 0
    const where = new Set()

    for (const token of tokens) {
      const { weight, field } = matchToken(token, doc.fields)
      if (weight > 0) {
        lexical += weight / FIELD_WEIGHTS.title
        hits += 1
        where.add(FIELD_LABELS[field])
      }
    }

    lexical = lexical / tokens.length
    const semantic = cosine(queryVector, doc.vector)

    // Every typed word should matter: reward courses that match all of them.
    const coverage = hits / tokens.length

    // A whole typed phrase ("web design") that appears in a course's terms.
    const phrase = normalize(query).trim()
    const phraseHit =
      phrase.includes(' ') &&
      [doc.skill.title, ...(doc.skill.keywords || [])].some((text) =>
        normalize(text).includes(phrase)
      )
      ? 1
      : 0

    const score = Math.min(
      1,
      0.6 * lexical + 0.22 * semantic * 2 + 0.1 * coverage + 0.2 * phraseHit
    )

    if (hits === 0 && semantic < 0.12) continue
    results.push({ skill: doc.skill, score, matchedIn: [...where] })
  }

  return results.sort((a, b) => b.score - a.score)
}

// ---------- Current course ----------

// Finds the catalog course the learner is on. Courses picked in Explore skills
// match exactly; roadmaps made with "Generate roadmap" are free text such as
// "Machine learning", so fall back to the closest course when it is clearly
// the same subject.
export function resolveCurrentSkill(title, selectedCourse, catalog) {
  if (selectedCourse?.number) {
    const byNumber = catalog.find((skill) => skill.number === selectedCourse.number)
    if (byNumber) return byNumber
  }

  const name = String(title || '').trim().toLowerCase()
  if (!name) return null

  const exact = catalog.find((skill) => skill.title.toLowerCase() === name)
  if (exact) return exact

  // Only trust a free-text match when one course clearly beats the others.
  const [top, second] = searchSkills(name, catalog)
  const clearWinner = top && top.score >= 0.7 && (!second || top.score - second.score >= 0.1)
  return clearWinner ? top.skill : null
}

// ---------- Recommendations ----------

// Keywords of this course that also describe the learner's current course,
// shown as readable words rather than stems.
function sharedTerms(contextTokens, skill) {
  const known = new Set(contextTokens)
  return (skill.keywords || []).filter((keyword) =>
    tokenize(keyword).some((token) => known.has(token))
  )
}

// context: { title, skill, excludeNumbers, boosts }
//   title           the learner's current course name (can be free text)
//   skill           the matching catalog course, if there is one
//   excludeNumbers  courses to leave out (current, finished)
//   boosts          { [number]: 0-1 } optional extra signal, e.g. from the server
// Returns [{ skill, score (0-1), reason }], best first.
export function recommendSkills(context, catalog, limit = 3) {
  const { title = '', skill: current = null, excludeNumbers = [], boosts = {} } = context
  const index = getIndex(catalog)
  const skip = new Set(excludeNumbers)
  if (current) skip.add(current.number)

  const candidates = index.docs.filter((doc) => !skip.has(doc.skill.number))
  const hasContext = Boolean(current || title.trim())

  // No current course yet: suggest popular, beginner-friendly starting points.
  if (!hasContext) {
    return candidates
      .filter((doc) => (doc.skill.prerequisites || []).length === 0)
      .map((doc) => ({
        skill: doc.skill,
        score: Math.min(1, doc.skill.popularity + (boosts[doc.skill.number] || 0) * 0.1),
        reason: 'Popular starting point with no prerequisites',
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }

  const contextText = current
    ? [
        current.title,
        current.title,
        ...(current.keywords || []),
        ...(current.milestones || []).map((item) => item.title),
      ].join(' ')
    : title

  const context_ = textVector(contextText, index)
  const contextTokens = [...context_.counts.keys()]

  const sims = candidates.map((doc) => cosine(context_.vector, doc.vector))
  const maxSim = Math.max(...sims, 0.0001)
  // A goal that matches nothing in the catalog gets no recommendations.
  if (!current && maxSim < 0.08) return []
  const currentLevel = current ? LEVEL_ORDER[current.level] ?? 0 : 0

  const scored = candidates.map((doc, i) => {
    const { skill } = doc
    const similarity = sims[i] / maxSim

    // Learning-path signals
    const isNextStep = current && (skill.prerequisites || []).includes(current.number) ? 1 : 0
    const isFoundation =
      current && (current.prerequisites || []).includes(skill.number) ? 1 : 0
    const sameTrack = current && skill.track === current.track ? 1 : 0
    const levelGap = (LEVEL_ORDER[skill.level] ?? 0) - currentLevel
    const levelFit = current ? (levelGap === 0 || levelGap === 1 ? 1 : levelGap < 0 ? 0.3 : 0) : 0.5

    const score = Math.min(
      1,
      0.5 * similarity +
        0.22 * isNextStep +
        0.08 * isFoundation +
        0.08 * sameTrack +
        0.07 * levelFit +
        0.05 * skill.popularity +
        0.1 * (boosts[skill.number] || 0)
    )

    const shared = sharedTerms(contextTokens, skill).slice(0, 3)
    let reason
    if (isNextStep) reason = `Natural next step after ${current.title}`
    else if (isFoundation) reason = `Strengthens the base for ${current.title}`
    else if (shared.length >= 1) reason = `Related to your course: ${shared.join(', ')}`
    else if (sameTrack) reason = `Builds more ${skill.track} skills`
    else reason = 'Complements what you are learning'

    return { skill, score, reason }
  })

  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}

// Handy for the UI: the same score for every course so cards can show a match.
export function scoreAll(context, catalog) {
  const ranked = recommendSkills(context, catalog, catalog.length)
  return new Map(ranked.map((item) => [item.skill.number, item]))
}