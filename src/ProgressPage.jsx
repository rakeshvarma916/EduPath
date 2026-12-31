import WeakTopics from './WeakTopics'
import { useEffect, useState } from 'react'
import CareerAdvisor from './CareerAdvisor'

function formatTestDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function useCourseTestHistory(apiBaseUrl, courseTitle) {
  const [data, setData] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!courseTitle) return undefined
    const controller = new AbortController()
    const query = new URLSearchParams({ courseTitle })

    fetch(`${apiBaseUrl}/api/test-results?${query}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load test history')
        return response.json()
      })
      .then((result) => {
        if (!controller.signal.aborted) {
          setData({
            courseTitle,
            status: 'ready',
            attempts: Array.isArray(result.attempts) ? result.attempts : [],
          })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setData({ courseTitle, status: 'error', attempts: [] })
        }
      })

    return () => controller.abort()
  }, [apiBaseUrl, courseTitle, reload])

  function refresh() {
    setData({ courseTitle, status: 'loading', attempts: [] })
    setReload((value) => value + 1)
  }

  const current = data?.courseTitle === courseTitle ? data : null
  return {
    attempts: current?.attempts || [],
    status: !courseTitle ? 'ready' : current?.status || 'loading',
    refresh,
  }
}

function TestInsights({ courseTitle, attempts, status, onOpenTest, onViewHistory, onRefresh }) {
  const latest = attempts[0]
  const best = attempts.length ? Math.max(...attempts.map((attempt) => attempt.percent)) : 0
  const change = attempts.length > 1 ? latest.percent - attempts[1].percent : null
  const recent = attempts.slice(0, 5).reverse()

  return (
    <section className="edupath-panel edupath-test-insights" aria-labelledby="test-insights-title">
      <p className="edupath-eyebrow">COURSE PERFORMANCE</p>
      <h2 id="test-insights-title">Test insights</h2>
      {status === 'loading' && <p role="status">Loading your scores…</p>}
      {status === 'error' && (
        <div>
          <p role="alert">Could not load test insights.</p>
          <button className="edupath-cancel-button" type="button" onClick={onRefresh}>Try again</button>
        </div>
      )}
      {status === 'ready' && !latest && (
        <>
          <p>{courseTitle
            ? 'Take your first course test to see your score trend here.'
            : 'Select a course and take a test to see your score trend here.'}</p>
          <button className="edupath-primary-button" type="button" onClick={onOpenTest}>
            Start test →
          </button>
        </>
      )}
      {status === 'ready' && latest && (
        <>
          <div className="edupath-insight-stats">
            <div><span>Latest score</span><strong>{latest.percent}%</strong></div>
            <div><span>Best score</span><strong>{best}%</strong></div>
          </div>
          <p className="edupath-insight-change">
            {change === null
              ? 'Complete another test to compare scores.'
              : change === 0
                ? 'Your score stayed the same as the previous attempt.'
                : `${change > 0 ? '+' : ''}${change} percentage points from your previous attempt.`}
          </p>
          <p className="edupath-insight-label">Recent score trend</p>
          <ol className="edupath-score-trend" aria-label="Recent test scores, oldest to newest">
            {recent.map((attempt) => {
              const date = new Date(attempt.takenAt)
              const label = Number.isNaN(date.getTime()) ? 'Attempt' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              return (
                <li key={attempt.id}>
                  <strong>{attempt.percent}%</strong>
                  <div className="edupath-score-track" aria-hidden="true">
                    <span style={{ height: `${Math.max(0, Math.min(100, attempt.percent))}%` }} />
                  </div>
                  <small>{label}</small>
                </li>
              )
            })}
          </ol>
          <button className="edupath-cancel-button" type="button" onClick={onViewHistory}>
            View test results →
          </button>
        </>
      )}
    </section>
  )
}

function TestHistory({ courseTitle, attempts, status, refresh, expanded, onExpandedChange }) {
  return (
    <section id="course-test-history" className="edupath-panel edupath-test-history" aria-labelledby="test-history-title">
      <div className="edupath-test-history-heading">
        <div>
          <p className="edupath-eyebrow">TEST RESULTS</p>
          <h2 id="test-history-title">Previous test attempts</h2>
          {courseTitle && <p>For {courseTitle}</p>}
        </div>
        <button className="edupath-cancel-button" type="button" onClick={refresh} disabled={!courseTitle || status === 'loading'}>
          Refresh
        </button>
      </div>

      {status === 'loading' && <p role="status">Loading test history…</p>}
      {status === 'error' && (
        <p role="alert">Could not load your test history. Check the backend and try Refresh.</p>
      )}
      {status === 'ready' && !courseTitle && <p>Select a course to see its test history.</p>}
      {status === 'ready' && courseTitle && attempts.length === 0 && (
        <p>No saved test attempts for {courseTitle} yet.</p>
      )}
      {status === 'ready' && attempts.length > 0 && (
        <details className="edupath-test-history-disclosure" open={expanded} onToggle={(event) => onExpandedChange(event.currentTarget.open)}>
          <summary>
            <span>
              {attempts.length} {attempts.length === 1 ? 'attempt' : 'attempts'} · Best score{' '}
              {Math.max(...attempts.map((attempt) => attempt.percent))}%
            </span>
            <svg className="edupath-history-chevron" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="m5 7 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="edupath-test-history-list">
            {attempts.map((attempt) => (
              <article className="edupath-test-history-item" key={attempt.id}>
                <div className="edupath-test-history-row">
                  <div>
                    <strong>{attempt.courseTitle}</strong>
                    <span>{formatTestDate(attempt.takenAt)}</span>
                  </div>
                  <div className="edupath-test-history-score">
                    <strong>{attempt.percent}%</strong>
                    <span>{attempt.correct} of {attempt.total} correct</span>
                  </div>
                </div>
                <div className="edupath-progress-track" aria-hidden="true">
                  <span style={{ width: `${attempt.percent}%` }} />
                </div>
                {Array.isArray(attempt.steps) && attempt.steps.length > 0 && (
                  <details>
                    <summary>Score by topic</summary>
                    <ul>
                      {attempt.steps.map((step, index) => (
                        <li key={index}>{step.title} · {step.correct}/{step.total} correct</li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}

const ACTIVITY_LABELS = [
  'No study time logged',
  'Less than 1 hour studied',
  '1 to 1.5 hours studied',
  '1.5 to 2 hours studied',
  '2+ hours studied',
]

function ProgressPage({
  apiBaseUrl,
  courseTitle,
  roadmap,
  roadmapProgress,
  completedMilestones,
  weeklySessionsCompleted,
  weeklySessionGoal,
  weeklyGoalProgress,
  trackedHours,
  trackedMinutes,
  sessionsRemaining,
  activityWeeks = [],
  weeklyGoalCopy,
  onBackToOverview,
  onOpenTest,
}) {
  const { attempts, status, refresh } = useCourseTestHistory(apiBaseUrl, courseTitle)
  const [historyExpanded, setHistoryExpanded] = useState(false)

  function viewTestHistory() {
    setHistoryExpanded(true)
    window.requestAnimationFrame(() => {
      document.getElementById('course-test-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const allDays = activityWeeks.flat()
  const activeDays = allDays.filter((level) => level > 0).length
  const nextMilestone = roadmap.find((item) => Number(item.progress) < 100)

  return (
    <>
      <section className="edupath-welcome">
        <div>
          <p className="edupath-eyebrow">STUDY INSIGHTS</p>
          <h1>My progress</h1>
          <p className="edupath-subtitle">
            Track your roadmap completion, weekly sessions, and 12-week study
            streak.
          </p>
        </div>

        <button
          className="edupath-primary-button"
          type="button"
          onClick={onBackToOverview}
        >
          Back to roadmap <span>→</span>
        </button>
      </section>

      <section className="edupath-stats" aria-label="Progress summary">
        <article className="edupath-stat-card">
          <div>
            <p>Roadmap completion</p>
            <strong>{roadmapProgress}%</strong>
            <span>
              {completedMilestones} of {roadmap.length} milestones complete
            </span>
          </div>
        </article>

        <article className="edupath-stat-card">
          <div>
            <p>This course, this week</p>
            <strong>
              {trackedHours}h {trackedMinutes}m
            </strong>
            <span>
              {weeklySessionsCompleted} of {weeklySessionGoal} sessions
            </span>
          </div>
        </article>

        <article className="edupath-stat-card">
          <div>
            <p>Active study days</p>
            <strong>{activeDays} days</strong>
            <span>Across the last 12 weeks</span>
          </div>
        </article>
      </section>

      <div className="edupath-content-grid">
        <div className="edupath-progress-main">
        <section className="edupath-panel">
          <div className="edupath-activity-heading">
            <div>
              <p>CONSISTENCY</p>
              <strong>12-week study activity</strong>
            </div>
            <span>1 cell = 1 day</span>
          </div>

          <div className="edupath-consistency-chart">
            <div className="edupath-weekday-labels" aria-hidden="true">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>

            <div className="edupath-activity-grid edupath-progress-heatmap">
              {allDays.map((value, index) => (
                <span
                  key={index}
                  className={`edupath-activity-cell level-${value}`}
                  title={ACTIVITY_LABELS[value] || ACTIVITY_LABELS[0]}
                />
              ))}
            </div>
          </div>

          <div className="edupath-activity-legend">
            <span>Less</span>
            <i className="level-0" />
            <i className="level-1" />
            <i className="level-2" />
            <i className="level-3" />
            <i className="level-4" />
            <span>More</span>
          </div>

          <div className="edupath-roadmap-progress">
            <span>
              <strong>
                {completedMilestones} of {roadmap.length}
              </strong>{' '}
              milestones complete
            </span>
            <strong>{roadmapProgress}%</strong>
          </div>

          <div className="edupath-progress-track">
            <span style={{ width: `${roadmapProgress}%` }} />
          </div>
        </section>

        <TestInsights
          courseTitle={courseTitle}
          attempts={attempts}
          status={status}
          onOpenTest={onOpenTest}
          onViewHistory={viewTestHistory}
          onRefresh={refresh}
        />
        <WeakTopics key={courseTitle || 'none'} apiBaseUrl={apiBaseUrl} courseTitle={courseTitle} roadmap={roadmap} attempts={attempts} status={status} />
        </div>
        <div className="edupath-progress-side">
        <aside className="edupath-panel edupath-goal-panel" id="progress">
          <p className="edupath-eyebrow">THIS WEEK</p>
          <h2>Your weekly goal</h2>
          <p className="edupath-goal-copy">
            {weeklyGoalCopy}
          </p>

          <div
            className="edupath-goal-circle"
            style={{ '--weekly-progress': `${weeklyGoalProgress}%` }}
            aria-label={`${weeklySessionsCompleted} of ${weeklySessionGoal} weekly sessions completed`}
          >
            <div>
              <strong>{weeklySessionsCompleted}</strong>
              <span>of {weeklySessionGoal} sessions</span>
            </div>
          </div>

          <div className="edupath-goal-note">
            <p>
              <strong>
                {sessionsRemaining === 0
                  ? 'Weekly goal completed.'
                  : `${sessionsRemaining} more ${
                      sessionsRemaining === 1 ? 'session' : 'sessions'
                    } to reach your goal.`}
              </strong>
              <br />
              {sessionsRemaining === 0
                ? 'Great work keeping your learning moving.'
                : `Time tracked on this course this week: ${trackedHours}h ${trackedMinutes}m. One session counts for every 30 minutes.`}
            </p>
          </div>
        </aside>
        <section className="edupath-panel edupath-next-step">
          <p className="edupath-eyebrow">NEXT STEP</p>
          <h2>{nextMilestone?.title || 'Roadmap complete'}</h2>
          <p>{nextMilestone?.description || 'Review your roadmap or choose your next course.'}</p>
          <button className="edupath-cancel-button" type="button" onClick={onBackToOverview}>
            Back to roadmap →
          </button>
        </section>
        </div>
      </div>

      <TestHistory
        courseTitle={courseTitle}
        attempts={attempts}
        status={status}
        refresh={refresh}
        expanded={historyExpanded}
        onExpandedChange={setHistoryExpanded}
      />
      <CareerAdvisor apiBaseUrl={apiBaseUrl} />
    </>
  )
}

export default ProgressPage
