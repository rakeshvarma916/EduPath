import { useState } from 'react'

function formatSavedDate(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'an earlier date'

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function PastCourses({
  pastCourses = [],
  highlightedId = null,
  onResume,
  onRemove,
}) {
  // The course whose "Remove" button was clicked and is waiting for a yes/no.
  const [confirmingId, setConfirmingId] = useState(null)

  return (
    <section
      className="edupath-panel edupath-past-panel"
      id="past-courses"
      aria-labelledby="past-courses-title"
    >
      <div className="edupath-section-heading">
        <div>
          <p className="edupath-eyebrow">YOUR HISTORY</p>
          <h2 id="past-courses-title">Past courses</h2>
          <p className="edupath-goal-copy">
            Courses you switched away from are saved here with your progress.
          </p>
        </div>
        <span className="edupath-skill-count">{pastCourses.length} saved</span>
      </div>

      <ul className="edupath-past-list">
        {pastCourses.map((course) => {
          const progress = Math.min(
            100,
            Math.max(0, Number(course.progress) || 0)
          )
          const isHighlighted = course.id === highlightedId
          const isConfirming = course.id === confirmingId

          return (
            <li
              className={`edupath-past-item ${
                isHighlighted ? 'is-highlighted' : ''
              }`}
              key={course.id}
            >
              <div className="edupath-past-info">
                <h3>
                  {course.title}
                  {isHighlighted && (
                    <span className="edupath-past-badge">Just switched</span>
                  )}
                </h3>
                <p>
                  Saved on {formatSavedDate(course.savedAt)} ·{' '}
                  {course.completedMilestones ?? 0} of{' '}
                  {course.totalMilestones ?? course.roadmap?.length ?? 0}{' '}
                  milestones complete
                </p>

                <div className="edupath-small-progress">
                  <span>
                    <i style={{ width: `${progress}%` }} />
                  </span>
                  <small>{progress}%</small>
                </div>
              </div>

              <div className="edupath-past-actions">
                {isConfirming ? (
                  <>
                    <span className="edupath-past-confirm-text" role="alert">
                      Remove this course?
                    </span>
                    <button
                      className="edupath-cancel-button edupath-past-resume"
                      type="button"
                      onClick={() => setConfirmingId(null)}
                      autoFocus
                    >
                      Keep
                    </button>
                    <button
                      className="edupath-past-remove-confirm"
                      type="button"
                      onClick={() => {
                        setConfirmingId(null)
                        onRemove(course.id)
                      }}
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="edupath-cancel-button edupath-past-resume"
                      type="button"
                      aria-label={`Resume ${course.title}`}
                      onClick={() => onResume(course.id)}
                    >
                      Resume
                    </button>
                    <button
                      className="edupath-past-remove"
                      type="button"
                      aria-label={`Remove ${course.title} from past courses`}
                      onClick={() => setConfirmingId(course.id)}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default PastCourses