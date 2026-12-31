import { useEffect, useState } from 'react'
import './learninginsights.css'

function weakSteps(attempts) {
  const groups = new Map()
  for (const attempt of attempts) {
    for (const step of Array.isArray(attempt.steps) ? attempt.steps : []) {
      if (!step.title || !Number.isFinite(step.total) || step.total <= 0) continue
      const key = step.title.trim().toLowerCase()
      const group = groups.get(key) || { title: step.title, correct: 0, total: 0 }
      group.correct += Number(step.correct) || 0
      group.total += step.total
      groups.set(key, group)
    }
  }
  return [...groups.values()]
    .map((step) => ({ ...step, percent: Math.round(100 * step.correct / step.total) }))
    .filter((step) => step.percent < 75)
    .sort((a, b) => a.percent - b.percent || b.total - a.total)
    .slice(0, 3)
}

function Practice({ apiBaseUrl, courseTitle, step, onClose }) {
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const title = step.title
  const description = step.description || ''
  const topics = step.topics

  useEffect(() => {
    const controller = new AbortController()
    fetch(apiBaseUrl + '/api/ai/quiz', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ title, description, topics, subject: courseTitle }),
    })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Could not create practice questions.')
        if (!Array.isArray(data.questions) || !data.questions.length) {
          throw new Error('No practice questions were returned.')
        }
        if (!controller.signal.aborted) {
          setQuestions(data.questions)
          setStatus('ready')
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'Could not load practice.')
          setStatus('error')
        }
      })
    return () => controller.abort()
  }, [apiBaseUrl, courseTitle, title, description, topics, revision])

  function retry() {
    setAnswers({})
    setQuestions([])
    setSubmitted(false)
    setError('')
    setStatus('loading')
    setRevision((value) => value + 1)
  }

  const allAnswered = questions.length > 0 && questions.every((_, index) => answers[index] !== undefined)
  const score = questions.filter((question, index) => answers[index] === question.answerIndex).length

  return (
    <section className="learning-practice" aria-label={'Practice ' + title}>
      <div className="learning-insight-heading">
        <h3>Practice {title}</h3>
        <button className="edupath-cancel-button" type="button" onClick={onClose}>Close</button>
      </div>
      {status === 'loading' && <p role="status">Creating practice questions…</p>}
      {status === 'error' && <p role="alert">{error}</p>}
      {status === 'error' && <button className="edupath-cancel-button" type="button" onClick={retry}>Try again</button>}
      {status === 'ready' && (
        <>
          <p>Practice is separate from your saved test scores.</p>
          {questions.map((question, index) => (
            <fieldset className="learning-practice-question" key={index} disabled={submitted}>
              <legend>{index + 1}. {question.question}</legend>
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex}>
                  <input
                    type="radio"
                    name={'practice-' + index}
                    checked={answers[index] === optionIndex}
                    onChange={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))}
                  />
                  {option}
                </label>
              ))}
              {submitted && <p>{answers[index] === question.answerIndex ? 'Correct. ' : 'Correct answer: ' + question.options[question.answerIndex] + '. '}{question.explanation}</p>}
            </fieldset>
          ))}
          {submitted ? (
            <>
              <p role="status">Score {score} of {questions.length}</p>
              <button className="edupath-primary-button" type="button" onClick={retry}>New practice</button>
            </>
          ) : (
            <button className="edupath-primary-button" type="button" disabled={!allAnswered} onClick={() => setSubmitted(true)}>
              Check answers
            </button>
          )}
        </>
      )}
    </section>
  )
}

function WeakTopics({ apiBaseUrl, courseTitle, roadmap = [], attempts, status }) {
  const [selected, setSelected] = useState(null)
  const topics = weakSteps(attempts)

  function start(topic) {
    const match = roadmap.find((item) => item.title?.trim().toLowerCase() === topic.title.trim().toLowerCase())
    setSelected({
      title: topic.title,
      description: match?.description || '',
      topics: Array.isArray(match?.topics) && match.topics.length ? match.topics : [topic.title],
    })
  }

  return (
    <section className="edupath-panel learning-weak-topics" aria-labelledby="weak-topics-title">
      <p className="edupath-eyebrow">PERSONALIZED PRACTICE</p>
      <h2 id="weak-topics-title">Topics to improve</h2>
      {status === 'loading' && <p role="status">Loading topic scores…</p>}
      {status === 'error' && <p role="alert">Topic scores are unavailable. Refresh your test history to try again.</p>}
      {status === 'ready' && !attempts.length && <p>Complete a course test to identify topics for practice.</p>}
      {status === 'ready' && attempts.length > 0 && !topics.length && <p>No scored steps are below 75% yet.</p>}
      {status === 'ready' && topics.length > 0 && (
        <>
          <p>Based on your saved test scores by step.</p>
          <ul className="learning-topic-list">
            {topics.map((topic) => (
              <li key={topic.title}>
                <div><strong>{topic.title}</strong><small>{topic.percent}% · {topic.correct}/{topic.total} correct</small></div>
                <button className="edupath-cancel-button" type="button" onClick={() => start(topic)}>Practice</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {selected && (
        <Practice
          key={selected.title}
          apiBaseUrl={apiBaseUrl}
          courseTitle={courseTitle}
          step={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}

export default WeakTopics
