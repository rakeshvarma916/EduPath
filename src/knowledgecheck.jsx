import { useEffect, useState } from 'react'

const PASS_RATIO = 0.75

// A short AI-written quiz for one roadmap step. Passing it unlocks completing
// the step; failing it shows explanations and offers a fresh set of questions.
function KnowledgeCheck({
  apiBaseUrl,
  title,
  description,
  topics,
  subject,
  onPass,
  onClose,
}) {
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadQuiz() {
      setLoading(true)
      setError('')
      setAnswers({})
      setSubmitted(false)

      try {
        const response = await fetch(`${apiBaseUrl}/api/ai/quiz`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ title, description, topics, subject }),
        })
        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Could not create a quiz right now.')
        }
        if (!cancelled) setQuestions(result.questions || [])
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof TypeError
              ? 'Cannot reach the EduPath server.'
              : loadError.message
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadQuiz()
    return () => {
      cancelled = true
    }
  }, [apiBaseUrl, title, description, topics, subject, attempt])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const score = questions.filter(
    (question, index) => answers[index] === question.answerIndex
  ).length
  const passed = questions.length > 0 && score / questions.length >= PASS_RATIO
  const allAnswered =
    questions.length > 0 && questions.every((_, index) => answers[index] !== undefined)

  return (
    <div className="edupath-modal-backdrop" onClick={onClose}>
      <section
        className="edupath-profile-modal edupath-quiz-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="knowledge-check-title"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="edupath-eyebrow">QUICK CHECK</p>
        <h2 id="knowledge-check-title">{title}</h2>

        {loading && <p>Creating your questions…</p>}

        {error && (
          <>
            <p className="login-error" role="alert">
              {error}
            </p>
            <div className="edupath-profile-form-actions">
              <button className="edupath-cancel-button" type="button" onClick={onClose}>
                Close
              </button>
              <button
                className="edupath-primary-button"
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Try again
              </button>
            </div>
          </>
        )}

        {!loading && !error && (
          <>
            <div className="edupath-quiz-list">
              {questions.map((question, qIndex) => (
                <fieldset className="edupath-quiz-question" key={qIndex} disabled={submitted}>
                  <legend>
                    {qIndex + 1}. {question.question}
                  </legend>

                  {question.options.map((option, oIndex) => {
                    const chosen = answers[qIndex] === oIndex
                    const state = !submitted
                      ? ''
                      : oIndex === question.answerIndex
                        ? 'correct'
                        : chosen
                          ? 'wrong'
                          : ''

                    return (
                      <label
                        className={`edupath-quiz-option ${chosen ? 'chosen' : ''} ${state}`}
                        key={oIndex}
                      >
                        <input
                          type="radio"
                          name={`question-${qIndex}`}
                          checked={chosen}
                          onChange={() =>
                            setAnswers((current) => ({ ...current, [qIndex]: oIndex }))
                          }
                        />
                        <span>{option}</span>
                      </label>
                    )
                  })}

                  {submitted && question.explanation && (
                    <p className="edupath-quiz-explanation">{question.explanation}</p>
                  )}
                </fieldset>
              ))}
            </div>

            {submitted && (
              <p
                className={`edupath-quiz-result ${passed ? 'passed' : 'failed'}`}
                role="status"
              >
                You scored {score} of {questions.length}.{' '}
                {passed
                  ? 'Nice work, you can mark this step complete.'
                  : 'Review the explanations above, then try a new set.'}
              </p>
            )}

            <div className="edupath-profile-form-actions">
              <button className="edupath-cancel-button" type="button" onClick={onClose}>
                Close
              </button>

              {!submitted ? (
                <button
                  className="edupath-primary-button"
                  type="button"
                  disabled={!allAnswered}
                  onClick={() => setSubmitted(true)}
                >
                  Check answers
                </button>
              ) : passed ? (
                <button className="edupath-primary-button" type="button" onClick={onPass}>
                  Mark step complete
                </button>
              ) : (
                <button
                  className="edupath-primary-button"
                  type="button"
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  Try new questions
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default KnowledgeCheck