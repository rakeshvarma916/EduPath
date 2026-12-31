import { useEffect, useMemo, useState } from 'react'
import './coursequiz.css'
import { hasQuiz, quizBank } from './quizBank'
import { skillCourses } from './skillCatalog'
import { resolveCurrentSkill } from './recommender'
import { getStepContent } from './courseTopics'

// A test for the course the student has selected. It answers a different
// question from the roadmap checkboxes: "how much do I actually know?"
//  1. Courses from Explore skills use the built-in question bank (no AI needed).
//  2. A custom roadmap that clearly matches a built-in course (for example
//     "Machine learning") borrows that course's questions.
//  3. Otherwise the AI quiz endpoint is used when the server has it switched on.
//  4. If not, a recall quiz is built from the roadmap's own steps and topics,
//     so a quiz is always available.
// Every attempt is saved per course in this browser so progress can be tracked.

const HISTORY_LIMIT = 10

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function questionsFromBank(courseNumber, exact = true) {
  const parts = quizBank[courseNumber] || []
  const all = []

  parts.forEach((part, milestone) => {
    part.forEach(([text, correct, w1, w2, w3, explanation = '']) => {
      const options = shuffle([correct, w1, w2, w3])
      // Only a course picked in Explore skills has the same steps as the bank,
      // so only then can answers be scored per milestone.
      all.push({ milestone: exact ? milestone : null, text, options, answerIndex: options.indexOf(correct), explanation })
    })
  })

  return all
}

const sameText = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()

function pick(list, count) {
  return shuffle(list).slice(0, count)
}

// A recall quiz made from the roadmap itself, for when no AI is available.
// It checks that the learner knows what each step covers; it cannot test deep
// subject knowledge, and the screen says so.
function questionsFromRoadmap(roadmap, goal, level) {
  const steps = roadmap
    .map((item, index) => ({
      title: item.title || `Step ${index + 1}`,
      topics: getStepContent(item, index, goal, level).topics || [],
      index,
    }))
    .filter((step) => step.topics.length > 0)

  if (steps.length < 2) return []

  const questions = []

  steps.forEach((step) => {
    const others = steps.filter((other) => other.index !== step.index)

    // "Which of these is part of <step>?"
    const foreign = others
      .flatMap((other) => other.topics)
      .filter((topic) => !step.topics.some((own) => sameText(own, topic)))
    const uniqueForeign = [...new Map(foreign.map((t) => [t.toLowerCase(), t])).values()]

    if (uniqueForeign.length >= 3) {
      const correct = pick(step.topics, 1)[0]
      const options = shuffle([correct, ...pick(uniqueForeign, 3)])
      questions.push({
        milestone: step.index,
        text: `Which of these is part of the step "${step.title}"?`,
        options,
        answerIndex: options.indexOf(correct),
        explanation: `"${correct}" is covered in the step "${step.title}". That step includes: ${step.topics.join(', ')}.`,
      })
    }

    // "Which step covers <topic>?"
    if (others.length >= 2) {
      const topic = pick(step.topics, 1)[0]
      const wrongTitles = others
        .filter((other) => !other.topics.some((t) => sameText(t, topic)))
        .map((other) => other.title)
      if (wrongTitles.length >= 2) {
        const options = shuffle([step.title, ...pick(wrongTitles, 3)])
        questions.push({
          milestone: step.index,
          text: `Which step covers "${topic}"?`,
          options,
          answerIndex: options.indexOf(step.title),
          explanation: `"${topic}" belongs to the step "${step.title}". That step includes: ${step.topics.join(', ')}.`,
        })
      }
    }
  })

  return questions.slice(0, 8)
}

function levelFor(percent) {
  if (percent >= 90) return { label: 'Mastered', tone: 'great' }
  if (percent >= 75) return { label: 'Proficient', tone: 'good' }
  if (percent >= 50) return { label: 'Developing', tone: 'mid' }
  return { label: 'Needs review', tone: 'low' }
}

function storageKey(courseId) {
  return `edupath-course-quiz-${courseId || 'starter'}`
}

function loadHistory(courseId) {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey(courseId)) || '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function saveHistory(courseId, history) {
  try {
    window.localStorage.setItem(storageKey(courseId), JSON.stringify(history))
  } catch {
    // The quiz still works if browser storage is unavailable.
  }
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

function CourseQuiz({
  apiBaseUrl,
  courseId,
  courseNumber,
  courseTitle,
  roadmap = [],
  roadmapProgress = 0,
  isStarter = false,
  onExplore,
}) {
  const [phase, setPhase] = useState('intro') // intro | loading | taking | result
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [error, setError] = useState('')
  const [history, setHistory] = useState(() => loadHistory(courseId))
  const [latest, setLatest] = useState(null)
  const [mode, setMode] = useState('bank') // bank | ai | recall

  // Switching course starts fresh with that course's own history.
  useEffect(() => {
    setHistory(loadHistory(courseId))
    setPhase('intro')
    setQuestions([])
    setAnswers({})
    setError('')
    setLatest(null)
  }, [courseId])

  // A course picked in Explore skills has its own number. A custom roadmap may
  // still clearly match one, in which case its questions are borrowed.
  const exact = hasQuiz(courseNumber)
  const matched = useMemo(
    () => (exact ? null : resolveCurrentSkill(courseTitle, null, skillCourses)),
    [exact, courseTitle]
  )
  const bankNumber = exact ? courseNumber : matched?.number
  const builtIn = hasQuiz(bankNumber)
  const milestoneTitles = useMemo(
    () => roadmap.map((item, index) => item.title || `Part ${index + 1}`),
    [roadmap]
  )

  const best = history.reduce((top, entry) => Math.max(top, entry.percent), 0)
  const last = history[history.length - 1] || null

  async function startQuiz() {
    setError('')
    setAnswers({})

    if (builtIn) {
      setMode('bank')
      setQuestions(questionsFromBank(bankNumber, exact))
      setPhase('taking')
      return
    }

    setPhase('loading')

    // Try AI first. If it is off or unreachable, fall back to a recall quiz.
    try {
      const topics = roadmap
        .flatMap((item) => [item.title, ...(item.topics || [])])
        .filter(Boolean)
        .slice(0, 8)

      const response = await fetch(`${apiBaseUrl}/api/ai/quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: courseTitle,
          description: `A course quiz covering the whole ${courseTitle} roadmap.`,
          topics,
          subject: courseTitle,
        }),
      })
      const result = await response.json()
      if (!response.ok || !(result.questions || []).length) throw new Error('AI unavailable')

      setMode('ai')
      setQuestions(result.questions.map((item) => ({ ...item, milestone: null })))
      setPhase('taking')
      return
    } catch {
      // fall through to the offline quiz
    }

    const recall = questionsFromRoadmap(roadmap, courseTitle, 'beginner')
    if (recall.length === 0) {
      setError('This roadmap does not have enough steps and topics to build a test yet.')
      setPhase('intro')
      return
    }

    setMode('recall')
    setQuestions(recall)
    setPhase('taking')
  }

  const allAnswered =
    questions.length > 0 && questions.every((_, index) => answers[index] !== undefined)

  function submit() {
    const correct = questions.filter((q, i) => answers[i] === q.answerIndex).length
    const percent = Math.round((correct / questions.length) * 100)

    const parts = milestoneTitles.length
      ? milestoneTitles.map((_, mi) => {
          const group = questions
            .map((q, i) => ({ q, i }))
            .filter(({ q }) => q.milestone === mi)
          return {
            correct: group.filter(({ q, i }) => answers[i] === q.answerIndex).length,
            total: group.length,
          }
        })
      : []

    const entry = {
      date: new Date().toISOString(),
      correct,
      total: questions.length,
      percent,
      parts,
    }

    const next = [...history, entry].slice(-HISTORY_LIMIT)
    setHistory(next)
    saveHistory(courseId, next)
    setLatest(entry)
    setPhase('result')
  }

  // ---------- nothing to quiz on yet ----------
  if (isStarter) {
    return (
      <section className="edupath-panel cq" aria-labelledby="cq-title">
        <p className="edupath-eyebrow">COURSE TEST</p>
        <h2 id="cq-title">Test what you have learned</h2>
        <p className="cq-muted">
          Choose a course first. Your test will then cover the important topics of that course, and your
          scores will show how well you know it.
        </p>
        {onExplore && (
          <button className="edupath-primary-button" type="button" onClick={onExplore}>
            Explore skills <span>→</span>
          </button>
        )}
      </section>
    )
  }

  // ---------- result ----------
  if (phase === 'result' && latest) {
    const level = levelFor(latest.percent)
    const scored = latest.parts
      .map((part, index) => ({ ...part, index, percent: part.total ? Math.round((part.correct / part.total) * 100) : null }))
      .filter((part) => part.percent !== null)
    const weakest = scored
      .filter((part) => part.percent < 75)
      .sort((a, b) => a.percent - b.percent)[0]

    let insight = ''
    if (latest.percent >= roadmapProgress + 20) {
      insight = 'You know more than your roadmap shows. Mark the steps you have finished as complete.'
    } else if (latest.percent <= roadmapProgress - 20) {
      insight = 'Your test score is lower than your roadmap progress. Revisit the steps below before moving on.'
    } else {
      insight = 'Your test score matches your roadmap progress. Keep going at this pace.'
    }

    return (
      <section className="edupath-panel cq" aria-labelledby="cq-title">
        <p className="edupath-eyebrow">TEST RESULT</p>
        <h2 id="cq-title">{courseTitle}</h2>

        {mode === 'recall' && (
          <p className="cq-notice">
            This is a quick recall test built from your roadmap. It tests whether you know
            what each step covers. For questions that test the subject itself, pick a course
            in Explore skills.
          </p>
        )}

        <div className="cq-score" role="status">
          <div className={`cq-score-ring tone-${level.tone}`}>
            <strong>{latest.percent}%</strong>
            <span>
              {latest.correct} of {latest.total}
            </span>
          </div>
          <div>
            <span className={`cq-level tone-${level.tone}`}>{level.label}</span>
            <p className="cq-muted">{insight}</p>
            {weakest && (
              <p className="cq-focus">
                Focus next: <strong>{milestoneTitles[weakest.index]}</strong>
              </p>
            )}
          </div>
        </div>

        {scored.length > 0 && (
          <div className="cq-parts">
            <h3>Score by milestone</h3>
            {scored.map((part) => (
              <div className="cq-part" key={part.index}>
                <span>{milestoneTitles[part.index]}</span>
                <div className="cq-bar" aria-hidden="true">
                  <i className={part.percent < 50 ? 'low' : part.percent < 75 ? 'mid' : 'good'} style={{ width: `${part.percent}%` }} />
                </div>
                <small>
                  {part.correct}/{part.total}
                </small>
              </div>
            ))}
          </div>
        )}

        <div className="cq-review">
          <h3>Review your answers</h3>
          {questions.map((question, qIndex) => (
            <fieldset className="edupath-quiz-question" key={qIndex} disabled>
              <legend>
                {qIndex + 1}. {question.text || question.question}
              </legend>
              {question.options.map((option, oIndex) => {
                const chosen = answers[qIndex] === oIndex
                const state =
                  oIndex === question.answerIndex ? 'correct' : chosen ? 'wrong' : ''
                return (
                  <label className={`edupath-quiz-option ${chosen ? 'chosen' : ''} ${state}`} key={oIndex}>
                    <input type="radio" checked={chosen} readOnly />
                    <span>{option}</span>
                  </label>
                )
              })}
              <div
                className={`cq-feedback ${answers[qIndex] === question.answerIndex ? 'right' : 'wrong'}`}
              >
                {answers[qIndex] === question.answerIndex ? (
                  <strong>Correct</strong>
                ) : (
                  <>
                    <strong>Not quite</strong>
                    <p>
                      Your answer: <span>{question.options[answers[qIndex]]}</span>
                    </p>
                    <p>
                      Correct answer: <span>{question.options[question.answerIndex]}</span>
                    </p>
                  </>
                )}
                {question.explanation && (
                  <p className="cq-feedback-why">
                    <b>Summary:</b> {question.explanation}
                  </p>
                )}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="cq-actions">
          <button className="edupath-cancel-button" type="button" onClick={() => setPhase('intro')}>
            Back to summary
          </button>
          <button className="edupath-primary-button" type="button" onClick={startQuiz}>
            Retake test <span>→</span>
          </button>
        </div>
      </section>
    )
  }

  // ---------- taking ----------
  if (phase === 'taking') {
    const answered = Object.keys(answers).length

    return (
      <section className="edupath-panel cq" aria-labelledby="cq-title">
        <div className="cq-head">
          <div>
            <p className="edupath-eyebrow">COURSE TEST</p>
            <h2 id="cq-title">{courseTitle}</h2>
          </div>
          <span className="edupath-skill-count">
            {answered} of {questions.length} answered
          </span>
        </div>

        {mode === 'recall' && (
          <p className="cq-notice">
            This is a quick recall test built from your roadmap. It tests whether you know
            what each step covers. For questions that test the subject itself, pick a course
            in Explore skills.
          </p>
        )}

        <div className="cq-progress" aria-hidden="true">
          <i style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>

        <div className="edupath-quiz-list">
          {questions.map((question, qIndex) => (
            <fieldset className="edupath-quiz-question" key={qIndex}>
              <legend>
                {qIndex + 1}. {question.text || question.question}
              </legend>
              {question.options.map((option, oIndex) => {
                const chosen = answers[qIndex] === oIndex
                return (
                  <label className={`edupath-quiz-option ${chosen ? 'chosen' : ''}`} key={oIndex}>
                    <input
                      type="radio"
                      name={`course-question-${qIndex}`}
                      checked={chosen}
                      onChange={() => setAnswers((current) => ({ ...current, [qIndex]: oIndex }))}
                    />
                    <span>{option}</span>
                  </label>
                )
              })}
            </fieldset>
          ))}
        </div>

        <div className="cq-actions">
          <button className="edupath-cancel-button" type="button" onClick={() => setPhase('intro')}>
            Cancel
          </button>
          <button className="edupath-primary-button" type="button" disabled={!allAnswered} onClick={submit}>
            Submit test
          </button>
        </div>
      </section>
    )
  }

  // ---------- intro / summary ----------
  const lastLevel = last ? levelFor(last.percent) : null

  return (
    <section className="edupath-panel cq" aria-labelledby="cq-title">
      <div className="cq-head">
        <div>
          <p className="edupath-eyebrow">COURSE TEST</p>
          <h2 id="cq-title">Test your knowledge of {courseTitle}</h2>
          <p className="cq-muted">
            {builtIn
              ? 'Six questions on the most important topics of this course. After you submit, every answer comes with the correct answer and a short summary.'
              : 'A short test built from your roadmap\u2019s steps and topics.'}{' '}
            Your score shows what you have actually learned, not just what you have ticked off.
          </p>
        </div>
      </div>

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      {last && (
        <div className="cq-summary">
          <div className="cq-stat">
            <span>Latest score</span>
            <strong>{last.percent}%</strong>
            <small className={`cq-level tone-${lastLevel.tone}`}>{lastLevel.label}</small>
          </div>
          <div className="cq-stat">
            <span>Best score</span>
            <strong>{best}%</strong>
            <small>{history.length} {history.length === 1 ? 'attempt' : 'attempts'}</small>
          </div>
          <div className="cq-stat">
            <span>Roadmap progress</span>
            <strong>{roadmapProgress}%</strong>
            <small>For comparison</small>
          </div>
        </div>
      )}

      {history.length > 1 && (
        <div className="cq-trend">
          <h3>Score history</h3>
          <div className="cq-trend-bars" role="img" aria-label={`Test scores: ${history.map((h) => `${h.percent}%`).join(', ')}`}>
            {history.map((entry, index) => (
              <div className="cq-trend-col" key={index} title={`${formatDate(entry.date)}: ${entry.percent}%`}>
                <i style={{ height: `${Math.max(entry.percent, 4)}%` }} />
                <small>{entry.percent}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="cq-actions">
        <button
          className="edupath-primary-button"
          type="button"
          onClick={startQuiz}
          disabled={phase === 'loading'}
        >
          {phase === 'loading' ? 'Creating your questions…' : last ? 'Take the test again' : 'Start the test'}
          {phase !== 'loading' && <span>→</span>}
        </button>
      </div>
    </section>
  )
}

export default CourseQuiz