import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './testpage.css'

const HISTORY_LIMIT = 10

function levelFor(percent) {
  if (percent >= 90) return { label: 'Mastered', tone: 'great', note: 'Excellent. You know this course very well.' }
  if (percent >= 75) return { label: 'Proficient', tone: 'good', note: 'Strong understanding, with a few gaps to close.' }
  if (percent >= 50) return { label: 'Developing', tone: 'mid', note: 'You know the basics. Review the topics you missed.' }
  return { label: 'Needs review', tone: 'low', note: 'Go back over the course material, then try again.' }
}

const historyKey = (courseId) => `edupath-course-test-${courseId || 'starter'}`
const progressKey = (courseId) => `edupath-fresh-test-progress-${courseId || 'starter'}`

function readJson(storage, key, fallback) {
  try {
    const value = JSON.parse(storage.getItem(key) || 'null')
    return value ?? fallback
  } catch {
    return fallback
  }
}

function writeJson(storage, key, value) {
  try {
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, JSON.stringify(value))
  } catch {
    // The test still works if browser storage is unavailable.
  }
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

const DIFFICULTY_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

function QuestionTags({ tags }) {
  if (!tags) return null
  return (
    <div className="tp-tags">
      <span className={`tp-tag level-${tags.difficulty}`}>{DIFFICULTY_LABEL[tags.difficulty]}</span>
      <span className={`tp-tag ${tags.source === 'related' ? 'related' : ''}`}>{tags.label}</span>
    </div>
  )
}

// Saves one finished test on the server so admins can see it. Returns true on success.
async function postTestResult(apiBaseUrl, payload) {
  try {
    const response = await fetch(`${apiBaseUrl}/api/test-results`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    return response.ok
  } catch {
    return false
  }
}

// ---------- page ----------

function TestPage({
  apiBaseUrl,
  courseId,
  studentKey = '',
  courseNumber,
  courseTitle,
  roadmap = [],
  roadmapProgress = 0,
  isStarter = false,
  onExplore,
  onBackToOverview,
}) {
  const requestRef = useRef(null)
  const [phase, setPhase] = useState('loading') // loading | taking | result | error
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [mode, setMode] = useState('fresh')
  const [selection, setSelection] = useState(null)
  const [showSummary, setShowSummary] = useState(false) // answer summary is hidden until asked for
  const [summaryFilter, setSummaryFilter] = useState('all') // all | wrong
  const [latest, setLatest] = useState(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState(() => readJson(window.localStorage, historyKey(courseId), []))

  const stepTitles = useMemo(
    () => roadmap.map((item, index) => item.title || `Step ${index + 1}`),
    [roadmap]
  )

  // Writes the question set that is currently on screen to sessionStorage so
  // that visiting another page and coming back does not lose any answers.
  useEffect(() => {
    if (phase === 'taking' || phase === 'result') {
      writeJson(window.sessionStorage, progressKey(courseId), {
        phase, questions, answers, mode, latest, selection,
      })
    }
  }, [phase, questions, answers, mode, latest, selection, courseId])

  const buildTest = useCallback(async () => {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setError('')
    setAnswers({})
    setLatest(null)
    setShowSummary(false)
    setSummaryFilter('all')
    setSelection(null)
    setMode('fresh')
    setPhase('loading')

    const recentKey = `edupath-fresh-questions-${studentKey}-${courseId || courseTitle}`
    const recent = readJson(window.localStorage, recentKey, [])
    try {
      const response = await fetch(`${apiBaseUrl}/api/ai/fresh-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        signal: controller.signal,
        body: JSON.stringify({
          courseTitle,
          steps: roadmap.map((item) => ({
            title: item.title,
            description: item.description,
            topics: Array.isArray(item.topics) ? item.topics : [],
          })),
          avoidQuestions: Array.isArray(recent) ? recent : [],
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not generate a new test.')
      if (!Array.isArray(data.questions) || data.questions.length < 8 || data.questions.length > 12) {
        throw new Error('The generated test was incomplete. Please try again.')
      }
      const paper = data.questions.map((q) => ({
        text: q.question,
        options: q.options,
        answerIndex: q.answerIndex,
        explanation: q.explanation,
        milestone: q.stepIndex,
      }))
      if (controller.signal.aborted) return
      const nextRecent = [...paper.map((q) => q.text), ...(Array.isArray(recent) ? recent : [])]
      writeJson(window.localStorage, recentKey, [...new Set(nextRecent)].slice(0, 60))
      setQuestions(paper)
      setPhase('taking')
    } catch (err) {
      if (controller.signal.aborted) return
      setError(err.message === 'Failed to fetch'
        ? 'Cannot reach the server. Start the backend and try again.'
        : err.message || 'Could not generate a new test.')
      setPhase('error')
    }
  }, [apiBaseUrl, courseId, courseTitle, roadmap, studentKey])

  useEffect(() => {
    setHistory(readJson(window.localStorage, historyKey(courseId), []))
    if (isStarter) return
    syncPending()
    const saved = readJson(window.sessionStorage, progressKey(courseId), null)
    if (saved?.phase === 'taking' && Array.isArray(saved.questions) && saved.questions.length) {
      setQuestions(saved.questions)
      setAnswers(saved.answers || {})
      setMode(saved.mode || 'fresh')
      setSelection(null)
      setLatest(null)
      setPhase('taking')
    } else {
      buildTest()
    }
    return () => requestRef.current?.abort()
    // Restore only when the selected course changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, isStarter, studentKey])

  // Sends any finished test that the server has not stored yet. This also
  // uploads tests taken before results were saved on the server.
  async function syncPending() {
    const key = historyKey(courseId)
    const pending = readJson(window.localStorage, key, []).filter((entry) => !entry.synced)

    for (const entry of pending) {
      const ok = await postTestResult(apiBaseUrl, {
        courseTitle,
        courseNumber: courseNumber || '',
        correct: entry.correct,
        total: entry.total,
        takenAt: entry.date,
        steps: (entry.parts || [])
          .map((part, index) => ({
            title: stepTitles[index] || `Step ${index + 1}`,
            correct: part.correct,
            total: part.total,
          }))
          .filter((step) => step.total > 0),
      })
      if (!ok) return

      const updated = readJson(window.localStorage, key, []).map((item) =>
        item.date === entry.date ? { ...item, synced: true } : item
      )
      writeJson(window.localStorage, key, updated)
      setHistory(updated)
    }
  }

  const answeredCount = Object.keys(answers).length
  const allAnswered = questions.length > 0 && answeredCount === questions.length

  function submit() {
    const correct = questions.filter((q, i) => answers[i] === q.answerIndex).length
    const percent = Math.round((correct / questions.length) * 100)

    const parts = stepTitles.map((_, mi) => {
      const group = questions.map((q, i) => ({ q, i })).filter(({ q }) => q.milestone === mi)
      return {
        correct: group.filter(({ q, i }) => answers[i] === q.answerIndex).length,
        total: group.length,
      }
    })

    // Per-question results feed the learner model (missed questions come first next time).
    const results = questions
      .map((q, i) => (q.id ? { id: q.id, correct: answers[i] === q.answerIndex } : null))
      .filter(Boolean)

    const entry = { date: new Date().toISOString(), correct, total: questions.length, percent, parts, results }
    const next = [...history, entry].slice(-HISTORY_LIMIT)

    setHistory(next)
    writeJson(window.localStorage, historyKey(courseId), next)
    setLatest(entry)
    setPhase('result')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    syncPending()
  }

  function retake() {
    writeJson(window.sessionStorage, progressKey(courseId), null)
    buildTest()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const header = (subtitle) => (
    <section className="edupath-welcome">
      <div>
        <p className="edupath-eyebrow">COURSE TEST</p>
        <h1>{isStarter ? 'Test your knowledge' : courseTitle}</h1>
        <p className="edupath-subtitle">{subtitle}</p>
      </div>
    </section>
  )

  // ---------- no course yet ----------
  if (isStarter) {
    return (
      <>
        {header('Choose a course first, then take a test on its most important topics.')}
        <section className="edupath-panel tp-panel">
          <h2>No course selected</h2>
          <p className="tp-muted">
            The test is built from the course you are learning. Pick a course in Explore
            skills, then come back here to start.
          </p>
          {onExplore && (
            <button className="edupath-primary-button" type="button" onClick={onExplore}>
              Explore skills <span>→</span>
            </button>
          )}
        </section>
      </>
    )
  }

  if (phase === 'loading') {
    return (
      <>
        {header('Preparing your test…')}
        <section className="edupath-panel tp-panel" role="status">
          <p className="tp-muted">Creating your questions…</p>
        </section>
      </>
    )
  }

  if (phase === 'error') {
    return (
      <>
        {header('The test could not be created.')}
        <section className="edupath-panel tp-panel">
          <p className="login-error" role="alert">{error}</p>
          <div className="tp-actions">
            <button className="edupath-primary-button" type="button" onClick={retake}>
              Try again
            </button>
          </div>
        </section>
      </>
    )
  }

  // ---------- result ----------
  if (phase === 'result' && latest) {
    const level = levelFor(latest.percent)
    const parts = latest.parts
      .map((part, index) => ({
        ...part,
        index,
        percent: part.total ? Math.round((part.correct / part.total) * 100) : null,
      }))
      .filter((part) => part.percent !== null)
    const weakest = parts.filter((p) => p.percent < 75).sort((a, b) => a.percent - b.percent)[0]
    const missed = questions.length - latest.correct
    const best = history.reduce((top, entry) => Math.max(top, entry.percent), 0)

    let insight
    if (latest.percent >= roadmapProgress + 20) {
      insight = 'You know more than your roadmap shows. Mark the steps you have finished as complete.'
    } else if (latest.percent <= roadmapProgress - 20) {
      insight = 'Your score is lower than your roadmap progress. Revisit the topics below before moving on.'
    } else {
      insight = 'Your score matches your roadmap progress. Keep going at this pace.'
    }

    return (
      <>
        {header('Test complete. Review every answer below.')}

        <section className="edupath-panel tp-panel" aria-labelledby="tp-result-title">
          <h2 id="tp-result-title" className="tp-sr">Your result</h2>
          <div className="tp-score" role="status">
            <div className={`tp-ring tone-${level.tone}`}>
              <strong>{latest.percent}%</strong>
              <span>{latest.correct} of {latest.total}</span>
            </div>
            <div className="tp-score-text">
              <span className={`tp-level tone-${level.tone}`}>{level.label}</span>
              <p>{level.note}</p>
              <p className="tp-muted">{insight}</p>
              {weakest && (
                <p className="tp-focus">
                  Focus next: <strong>{stepTitles[weakest.index]}</strong>
                </p>
              )}
            </div>
          </div>

          <div className="tp-stats">
            <div><span>Correct</span><strong>{latest.correct}</strong></div>
            <div><span>Missed</span><strong>{missed}</strong></div>
            <div><span>Best score</span><strong>{best}%</strong></div>
            <div><span>Attempts</span><strong>{history.length}</strong></div>
          </div>

          {parts.length > 0 && (
            <div className="tp-parts">
              <h3>Score by step</h3>
              {parts.map((part) => (
                <div className="tp-part" key={part.index}>
                  <span>{stepTitles[part.index]}</span>
                  <div className="tp-bar" aria-hidden="true">
                    <i
                      className={part.percent < 50 ? 'low' : part.percent < 75 ? 'mid' : 'good'}
                      style={{ width: `${part.percent}%` }}
                    />
                  </div>
                  <small>{part.correct}/{part.total}</small>
                </div>
              ))}
            </div>
          )}

          {history.length > 1 && (
            <div className="tp-history">
              <h3>Your attempts</h3>
              <div
                className="tp-history-bars"
                role="img"
                aria-label={`Test scores: ${history.map((h) => `${h.percent}%`).join(', ')}`}
              >
                {history.map((entry, index) => (
                  <div className="tp-history-col" key={index} title={`${formatDate(entry.date)}: ${entry.percent}%`}>
                    <i style={{ height: `${Math.max(entry.percent, 4)}%` }} />
                    <small>{entry.percent}</small>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="tp-actions">
            {onBackToOverview && (
              <button className="edupath-cancel-button" type="button" onClick={onBackToOverview}>
                Back to overview
              </button>
            )}
            <button className="edupath-primary-button" type="button" onClick={retake}>
              Retake test <span>→</span>
            </button>
          </div>
        </section>

        <section className="edupath-panel tp-summary-toggle" aria-labelledby="tp-toggle-title">
          <div>
            <h2 id="tp-toggle-title">Answer summary</h2>
            <p className="tp-muted">
              See every question with the correct answer and a short explanation.
              {missed > 0
                ? ` ${missed} ${missed === 1 ? 'question was' : 'questions were'} answered incorrectly.`
                : ' You answered every question correctly.'}
            </p>
          </div>
          <button
            className="edupath-primary-button"
            type="button"
            aria-expanded={showSummary}
            aria-controls="tp-review"
            onClick={() => {
              const next = !showSummary
              setShowSummary(next)
              if (next) {
                window.setTimeout(
                  () => document.getElementById('tp-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
                  50
                )
              }
            }}
          >
            {showSummary ? 'Hide answer summary' : 'Show answer summary'}
          </button>
        </section>

        {showSummary && (
          <section className="tp-review" id="tp-review" aria-labelledby="tp-review-title">
            <div className="tp-review-head">
              <h2 id="tp-review-title">Question by question</h2>
              {missed > 0 && (
                <div className="tp-filter" role="group" aria-label="Which questions to show">
                  <button
                    type="button"
                    className={summaryFilter === 'all' ? 'active' : ''}
                    aria-pressed={summaryFilter === 'all'}
                    onClick={() => setSummaryFilter('all')}
                  >
                    All ({questions.length})
                  </button>
                  <button
                    type="button"
                    className={summaryFilter === 'wrong' ? 'active' : ''}
                    aria-pressed={summaryFilter === 'wrong'}
                    onClick={() => setSummaryFilter('wrong')}
                  >
                    Incorrect only ({missed})
                  </button>
                </div>
              )}
            </div>

            {questions.map((question, qIndex) => {
              const right = answers[qIndex] === question.answerIndex
              if (summaryFilter === 'wrong' && right) return null

              return (
                <article className={`tp-question ${right ? 'is-right' : 'is-wrong'}`} key={qIndex}>
                  <header>
                    <span className="tp-number">{qIndex + 1}</span>
                    <h3>{question.text}</h3>
                    <span className={`tp-chip ${right ? 'right' : 'wrong'}`}>
                      {right ? 'Correct' : 'Incorrect'}
                    </span>
                  </header>

                  <QuestionTags tags={question.tags} />

                  <ul className="tp-options">
                    {question.options.map((option, oIndex) => {
                      const isAnswer = oIndex === question.answerIndex
                      const chosen = answers[qIndex] === oIndex
                      return (
                        <li
                          key={oIndex}
                          className={`${isAnswer ? 'is-answer' : ''} ${chosen && !isAnswer ? 'is-chosen-wrong' : ''}`}
                        >
                          <span>{option}</span>
                          {isAnswer && <b>Correct answer</b>}
                          {chosen && !isAnswer && <b>Your answer</b>}
                          {chosen && isAnswer && <b>Your answer</b>}
                        </li>
                      )
                    })}
                  </ul>

                  <div className="tp-summary">
                    {!right && (
                      <p>
                        <strong>Correct answer:</strong> {question.options[question.answerIndex]}
                      </p>
                    )}
                    {question.explanation && (
                      <p>
                        <strong>Summary:</strong> {question.explanation}
                      </p>
                    )}
                  </div>
                </article>
              )
            })}
          </section>
        )}
      </>
    )
  }

  // ---------- taking the test ----------
  return (
    <>
      {header(
        `${questions.length} questions on the most important topics. Answer every question, then submit.`
      )}

      <p className="tp-notice">
        This paper covers the selected course. A new paper is generated for each attempt.
      </p>

      <div className="tp-progress" aria-hidden="true">
        <i style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
      </div>

      <div className="tp-list">
        {questions.map((question, qIndex) => (
          <fieldset className="tp-question" key={qIndex}>
            <legend>
              <span className="tp-number">{qIndex + 1}</span>
              <span className="tp-legend-text">{question.text}</span>
            </legend>
            <QuestionTags tags={question.tags} />

            <div className="tp-choices">
              {question.options.map((option, oIndex) => {
                const chosen = answers[qIndex] === oIndex
                return (
                  <label className={`tp-choice ${chosen ? 'chosen' : ''}`} key={oIndex}>
                    <input
                      type="radio"
                      name={`test-question-${qIndex}`}
                      checked={chosen}
                      onChange={() => setAnswers((current) => ({ ...current, [qIndex]: oIndex }))}
                    />
                    <span>{option}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="tp-submitbar">
        <span>
          <strong>{answeredCount}</strong> of {questions.length} answered
        </span>
        <button className="edupath-primary-button" type="button" disabled={!allAnswered} onClick={submit}>
          Submit test
        </button>
      </div>
    </>
  )
}

export default TestPage
