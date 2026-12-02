const ACTIVITY_LABELS = [
  'No study time logged',
  'Less than 1 hour studied',
  '1 to 1.5 hours studied',
  '1.5 to 2 hours studied',
  '2+ hours studied',
]

function ProgressPage({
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
}) {
  const allDays = activityWeeks.flat()
  const activeDays = allDays.filter((level) => level > 0).length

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
      </div>
    </>
  )
}

export default ProgressPage