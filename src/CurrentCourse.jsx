function CurrentCourse({
  title,
  isStarter = false,
  levelLabel = '',
  weeklyHours = 4,
  progress = 0,
  completed = 0,
  total = 0,
  nextTitle = '',
  url = '',
  onExplore,
}) {
  const percent = Math.min(100, Math.max(0, Number(progress) || 0))
  const allDone = total > 0 && !nextTitle

  return (
    <section
      className="edupath-current-course"
      aria-labelledby="current-course-title"
    >
      <div className="edupath-current-main">
        <p className="edupath-current-label">
          CURRENT COURSE
        </p>

        <h2 id="current-course-title">{title}</h2>

        <ul className="edupath-current-meta">
          {levelLabel && <li>{levelLabel}</li>}
          <li>{weeklyHours} hrs / week</li>
          <li>
            {completed} of {total} milestones
          </li>
        </ul>

        {isStarter ? (
          <p className="edupath-current-next">
            This is a sample plan. Generate a roadmap or explore skills to pick
            your own course.
          </p>
        ) : allDone ? (
          <p className="edupath-current-next">
            <strong>All milestones complete.</strong> Choose your next skill to
            keep going.
          </p>
        ) : (
          nextTitle && (
            <p className="edupath-current-next">
              Next up: <strong>{nextTitle}</strong>
            </p>
          )
        )}
      </div>

      <div className="edupath-current-side">
        <div className="edupath-current-percent">{percent}%</div>

        <div
          className="edupath-current-track"
          role="progressbar"
          aria-label={`${title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>

        <div className="edupath-current-actions">
          {url && (
            <a
              className="edupath-current-link"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              Open course <span aria-hidden="true">↗</span>
            </a>
          )}

          {(isStarter || allDone) && onExplore && (
            <button
              className="edupath-current-button"
              type="button"
              onClick={onExplore}
            >
              Explore skills
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export default CurrentCourse