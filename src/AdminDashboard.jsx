import AdminAnalytics from './AdminAnalytics'
import AdminLearningInsights from './AdminLearningInsights'
import { useEffect, useState } from 'react'
import './App.css'
// File is named Admin.css - the import must match exactly (Linux hosts are case-sensitive).
import './Admin.css'
import { getStepContent } from './courseTopics'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? '' : 'http://localhost:5000')

const MIN_PASSWORD_LENGTH = 8

function formatDate(value) {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatHours(seconds) {
  const hours = Math.floor((seconds || 0) / 3600)
  const minutes = Math.floor(((seconds || 0) % 3600) / 60)
  return `${hours}h ${minutes}m`
}

function clampPercent(value) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)))
}

function EyeIcon({ crossed }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <path d="M3 3l18 18" />}
    </svg>
  )
}

/* ---------- Risk badge + finish estimate ---------- */

const RISK_LABELS = {
  high: 'At risk',
  medium: 'Slowing down',
  low: 'On track',
  new: 'New',
  done: 'Completed',
}

function RiskBadge({ risk }) {
  if (!risk) return null
  return (
    <span
      className={`admin-risk admin-risk-${risk.level}`}
      title={(risk.reasons || []).join('. ')}
    >
      {RISK_LABELS[risk.level] || risk.level}
    </span>
  )
}

function estimateText(estimate) {
  if (!estimate) return ''
  if (estimate.status === 'ok') {
    return `At the recent pace, about ${estimate.weeksRemaining} weeks left (around ${formatDate(estimate.finishDate)}).`
  }
  if (estimate.status === 'low_pace') return 'Studying too little recently to estimate a finish date.'
  if (estimate.status === 'not_enough_data') return 'Not enough progress or study time yet to estimate a finish date.'
  if (estimate.status === 'too_far') return 'At the recent pace, more than two years to finish.'
  return ''
}

/* ---------- Change password ---------- */

function PasswordField({ id, label, value, onChange, autoComplete, disabled }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="login-field">
      <label htmlFor={id}>{label}</label>
      <div className="login-password-field">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          disabled={disabled}
          required
        />
        <button
          className="login-password-toggle"
          type="button"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
        >
          <EyeIcon crossed={visible} />
        </button>
      </div>
    </div>
  )
}

function ChangePasswordModal({ onClose }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setError('')

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    if (newPassword === currentPassword) {
      setError('Choose a password that is different from the current one.')
      return
    }

    setSaving(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword }),
      })

      let result = {}
      try {
        result = await response.json()
      } catch {
        result = {}
      }

      if (!response.ok) {
        throw new Error(result.error || 'Could not change the password.')
      }

      setDone(true)
    } catch (submitError) {
      setError(
        submitError instanceof TypeError
          ? 'Cannot reach the EduPath server. Try again in a moment.'
          : submitError.message
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="edupath-modal-backdrop" onClick={saving ? undefined : onClose}>
      <section
        className="edupath-profile-modal admin-password-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-password-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="admin-password-title">Change password</h2>

        {done ? (
          <>
            <p className="admin-success" role="status">
              Your password has been updated. Use the new password the next
              time you sign in.
            </p>
            <div className="edupath-profile-form-actions">
              <button className="edupath-primary-button" type="button" onClick={onClose}>
                Done
              </button>
            </div>
          </>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <PasswordField
              id="admin-current-password"
              label="Current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              disabled={saving}
            />
            <PasswordField
              id="admin-new-password"
              label="New password"
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              disabled={saving}
            />
            <p className="admin-field-hint">
              At least {MIN_PASSWORD_LENGTH} characters.
            </p>
            <PasswordField
              id="admin-confirm-password"
              label="Confirm new password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              disabled={saving}
            />

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <div className="edupath-profile-form-actions">
              <button
                className="edupath-cancel-button"
                type="button"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="edupath-primary-button"
                type="submit"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Update password'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

/* ---------- Course drill-down ---------- */

function MilestoneRow({ milestone, index, goal, level }) {
  const [open, setOpen] = useState(false)
  const percent = clampPercent(milestone.progress)
  const content = getStepContent(milestone, index, goal, level)

  return (
    <li className="admin-milestone">
      <button
        className="admin-milestone-head"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="admin-milestone-title">{milestone.title}</span>
        <span className="admin-milestone-percent">
          {percent >= 100 ? 'Complete' : `${percent}%`}
        </span>
      </button>

      <div className="edupath-small-progress admin-milestone-bar">
        <span>
          <i style={{ width: `${percent}%` }} />
        </span>
      </div>

      {open && (
        <div className="admin-milestone-body">
          <p>{content.description}</p>
          <ul>
            {content.topics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        </div>
      )}
    </li>
  )
}

function CourseBlock({ title, subtitle, roadmap, progress, goal, level, defaultOpen }) {
  const [open, setOpen] = useState(Boolean(defaultOpen))
  const percent = clampPercent(progress)
  const done = roadmap.filter((m) => clampPercent(m.progress) >= 100).length

  return (
    <article className="admin-course">
      <button
        className="admin-course-head"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="admin-course-heading">
          <strong>{title}</strong>
          <small>
            {subtitle ? `${subtitle} · ` : ''}
            {done} of {roadmap.length} milestones
          </small>
        </span>
        <span className="admin-course-percent">{percent}%</span>
        <span className="admin-chevron" aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>

      <div className="edupath-progress-track">
        <span style={{ width: `${percent}%` }} />
      </div>

      {open &&
        (roadmap.length === 0 ? (
          <p className="admin-empty">No milestones in this course.</p>
        ) : (
          <ul className="admin-milestone-list">
            {roadmap.map((milestone, index) => (
              <MilestoneRow
                key={milestone.id || milestone.title}
                milestone={milestone}
                index={index}
                goal={goal}
                level={level}
              />
            ))}
          </ul>
        ))}
    </article>
  )
}

/* ---------- Test results ---------- */

function testTone(percent) {
  if (percent >= 75) return 'good'
  if (percent >= 50) return 'mid'
  return 'low'
}

function TestBadge({ tests }) {
  if (!tests?.taken) {
    return <span className="admin-test admin-test-none">Not taken</span>
  }

  return (
    <span
      className={`admin-test admin-test-${testTone(tests.latestPercent)}`}
      title={`Best ${tests.bestPercent}% · last test ${formatDate(tests.lastTakenAt)}`}
    >
      {tests.latestPercent}%
      <small>
        {' '}
        · {tests.attempts} {tests.attempts === 1 ? 'attempt' : 'attempts'}
      </small>
    </span>
  )
}

function weakestStep(steps) {
  const scored = (Array.isArray(steps) ? steps : [])
    .filter((step) => step.total > 0)
    .map((step) => ({ ...step, percent: Math.round((step.correct / step.total) * 100) }))
    .filter((step) => step.percent < 75)
    .sort((a, b) => a.percent - b.percent)
  return scored[0] || null
}

function TestResults({ tests }) {
  const summary = tests?.summary
  const attempts = Array.isArray(tests?.attempts) ? tests.attempts : []

  return (
    <>
      <h3 className="admin-detail-subheading">Test results</h3>

      {!summary?.taken ? (
        <p className="admin-empty">This student has not taken a test yet.</p>
      ) : (
        <>
          <div className="admin-test-summary">
            <div>
              <span>Tests taken</span>
              <strong>{summary.attempts}</strong>
            </div>
            <div>
              <span>Latest score</span>
              <strong>{summary.latestPercent}%</strong>
            </div>
            <div>
              <span>Best score</span>
              <strong>{summary.bestPercent}%</strong>
            </div>
            <div>
              <span>Last test</span>
              <strong>{formatDate(summary.lastTakenAt)}</strong>
            </div>
          </div>

          <ul className="admin-attempts">
            {attempts.map((attempt) => {
              const weak = weakestStep(attempt.steps)
              return (
                <li key={attempt.id}>
                  <div className="admin-attempt-head">
                    <strong>{attempt.courseTitle}</strong>
                    <span className={`admin-test admin-test-${testTone(attempt.percent)}`}>
                      {attempt.percent}%
                    </span>
                  </div>
                  <div className="edupath-small-progress">
                    <span>
                      <i style={{ width: `${clampPercent(attempt.percent)}%` }} />
                    </span>
                    <small>
                      {attempt.correct}/{attempt.total} correct
                    </small>
                  </div>
                  <small className="admin-attempt-meta">
                    {formatDate(attempt.takenAt)}
                    {weak
                      ? ` · Weakest step: ${weak.title} (${weak.correct}/${weak.total})`
                      : ''}
                  </small>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </>
  )
}

function StudentDetail({ detail }) {
  const plan = detail.plan || {}
  const roadmap = Array.isArray(plan.roadmap) ? plan.roadmap : []
  const pastCourses = Array.isArray(plan.pastCourses) ? plan.pastCourses : []
  const goal = plan.generatedGoal || plan.goal || ''
  const level = plan.level || 'beginner'

  const currentTitle =
    plan.selectedCourse?.title ||
    plan.generatedGoal ||
    detail.student.currentCourse ||
    plan.goal ||
    'Current course'

  return (
    <>
      <h2>{detail.student.name}</h2>
      <p>
        {detail.student.email}
        {detail.student.mobile ? ` · ${detail.student.mobile}` : ''}
      </p>
      <p>
        <small>Joined {formatDate(detail.student.joinedAt)}</small>
      </p>

      {detail.risk && (
        <div className="admin-insight">
          <RiskBadge risk={detail.risk} />
          <span>{(detail.risk.reasons || []).join(' · ')}</span>
        </div>
      )}
      {estimateText(detail.estimate) && (
        <p className="admin-estimate">{estimateText(detail.estimate)}</p>
      )}

      <TestResults tests={detail.tests} />

      <h3 className="admin-detail-subheading">Current course</h3>
      {roadmap.length === 0 ? (
        <p className="admin-empty">No roadmap started yet.</p>
      ) : (
        <CourseBlock
          title={currentTitle}
          subtitle="In progress"
          roadmap={roadmap}
          progress={plan.roadmapProgress}
          goal={goal}
          level={level}
          defaultOpen
        />
      )}

      <h3 className="admin-detail-subheading">
        Past courses ({pastCourses.length})
      </h3>
      {pastCourses.length === 0 ? (
        <p className="admin-empty">No past courses.</p>
      ) : (
        <div className="admin-course-list">
          {pastCourses.map((course) => (
            <CourseBlock
              key={course.id}
              title={course.title}
              subtitle={`Saved ${formatDate(course.savedAt)}`}
              roadmap={Array.isArray(course.roadmap) ? course.roadmap : []}
              progress={course.progress}
              goal={course.title}
              level={course.level || level}
            />
          ))}
        </div>
      )}
    </>
  )
}

/* ---------- Sidebar / topbar profile (same look as the student's) ---------- */

function AdminProfile({ admin, onChangePassword, onLogout, compact = false }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const initials = (admin.email || 'A').slice(0, 2).toUpperCase()

  function choose(action) {
    setMenuOpen(false)
    action()
  }

  return (
    <div className={`edupath-profile-wrap ${compact ? 'compact' : ''}`}>
      {compact ? (
        <button
          className="edupath-avatar small edupath-avatar-trigger"
          type="button"
          aria-label="Open account menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {initials}
        </button>
      ) : (
        <div className="edupath-profile">
          <div className="edupath-avatar">{initials}</div>
          <div className="edupath-profile-text">
            <strong>Administrator</strong>
            <span title={admin.email}>{admin.email}</span>
          </div>
          <button
            className="edupath-profile-menu"
            type="button"
            aria-label="Open account menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            •••
          </button>
        </div>
      )}

      {menuOpen && (
        <div className="edupath-profile-dropdown admin-profile-dropdown">
          <button
            className="edupath-profile-menu-action"
            type="button"
            onClick={() => choose(onChangePassword)}
          >
            Change password
          </button>
          <button
            className="edupath-profile-menu-action"
            type="button"
            onClick={() => choose(onLogout)}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

/* ---------- Dashboard ---------- */

function AdminDashboard({ admin, onLogout }) {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [attentionOnly, setAttentionOnly] = useState(false)
  const [noTestOnly, setNoTestOnly] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadStudents() {
      setLoading(true)
      setError('')

      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/students`, {
          credentials: 'include',
        })
        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Could not load students.')
        }

        if (!cancelled) setStudents(result.students || [])
      } catch (loadError) {
        if (!cancelled) setError(loadError.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadStudents()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedId) {
      setDetail(null)
      setDetailError('')
      return
    }

    let cancelled = false

    async function loadDetail() {
      setDetailLoading(true)
      setDetailError('')

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/admin/students/${selectedId}`,
          { credentials: 'include' }
        )
        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Could not load this student.')
        }

        if (!cancelled) setDetail(result)
      } catch (loadError) {
        if (!cancelled) {
          setDetail(null)
          setDetailError(loadError.message)
        }
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    }

    loadDetail()
    return () => {
      cancelled = true
    }
  }, [selectedId])

  useEffect(() => {
    if (!selectedId) return
    function onKeyDown(event) {
      if (event.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId])

  const needsAttention = (student) =>
    ['high', 'medium'].includes(student.risk?.level)

  const filteredStudents = students.filter((student) => {
    if (attentionOnly && !needsAttention(student)) return false
    if (noTestOnly && student.tests?.taken) return false
    const term = search.trim().toLowerCase()
    if (!term) return true
    return (
      (student.name || '').toLowerCase().includes(term) ||
      (student.email || '').toLowerCase().includes(term) ||
      (student.currentCourse || '').toLowerCase().includes(term)
    )
  })

  const averageProgress = students.length
    ? Math.round(
        students.reduce((sum, st) => sum + (Number(st.roadmapProgress) || 0), 0) /
          students.length
      )
    : 0
  const attentionCount = students.filter(needsAttention).length
  const testTakers = students.filter((student) => student.tests?.taken)
  const averageTestScore = testTakers.length
    ? Math.round(
        testTakers.reduce((sum, st) => sum + (Number(st.tests.latestPercent) || 0), 0) /
          testTakers.length
      )
    : null

  return (
    <div className="edupath-app admin-dashboard">
      <aside className="edupath-sidebar">
        <div className="edupath-brand">
          <span className="edupath-brand-mark">E</span>
          <span>EduPath</span>
        </div>

        <p className="edupath-nav-label">ADMIN SPACE</p>

        <nav className="edupath-nav" aria-label="Main navigation">
          <button className="edupath-nav-link active" type="button" aria-current="page">
            Students
          </button>
        </nav>

        <div className="edupath-sidebar-spacer" />

        <AdminProfile
          admin={admin}
          onChangePassword={() => setShowPassword(true)}
          onLogout={onLogout}
        />
      </aside>

      <main className="edupath-main">
        <header className="edupath-topbar">
          <span className="edupath-breadcrumb">Workspace / Students</span>

          <div className="edupath-topbar-actions">
            <input
              type="search"
              placeholder="Search name, email or course…"
              aria-label="Search students"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <AdminProfile
              admin={admin}
              onChangePassword={() => setShowPassword(true)}
              onLogout={onLogout}
              compact
            />
          </div>
        </header>

        <section className="edupath-welcome">
          <div>
            <p className="edupath-eyebrow">OVERVIEW</p>
            <h1>Student progress</h1>
            <p className="edupath-subtitle">
              Select a student to see their courses, test results and progress.
            </p>
          </div>
        </section>

        <section className="edupath-stats" aria-label="Summary">
          <article className="edupath-stat-card">
            <div>
              <p>Registered students</p>
              <strong>{students.length}</strong>
              <span>Total accounts</span>
            </div>
          </article>
          <article className="edupath-stat-card">
            <div>
              <p>Average roadmap progress</p>
              <strong>{averageProgress}%</strong>
              <span>Across all students</span>
            </div>
          </article>
          <article className="edupath-stat-card">
            <div>
              <p>Needs attention</p>
              <strong>{attentionCount}</strong>
              <span>Inactive or falling behind</span>
            </div>
          </article>
          <article className="edupath-stat-card">
            <div>
              <p>Tests taken</p>
              <strong>
                {testTakers.length} of {students.length}
              </strong>
              <span>
                {averageTestScore === null
                  ? 'No tests taken yet'
                  : `Average latest score ${averageTestScore}%`}
              </span>
            </div>
          </article>
        </section>

        {!loading && !error && <AdminAnalytics apiBaseUrl={API_BASE_URL} />}

        {!loading && !error && (
          <AdminLearningInsights apiBaseUrl={API_BASE_URL} students={students} onSelectStudent={setSelectedId} />
        )}

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p>Loading students…</p>
        ) : filteredStudents.length === 0 ? (
          <div className="edupath-panel">
            <p className="admin-empty">
              {students.length === 0
                ? 'No students have registered yet.'
                : 'No students match that search.'}
            </p>
          </div>
        ) : (
          <div className="edupath-panel admin-table-panel">
            <div className="edupath-section-heading">
              <div>
                <p className="edupath-eyebrow">ALL STUDENTS</p>
                <h2>Learner activity</h2>
              </div>
              <div className="admin-panel-tools">
                <label className="admin-filter">
                  <input
                    type="checkbox"
                    checked={attentionOnly}
                    onChange={(event) => setAttentionOnly(event.target.checked)}
                  />
                  Needs attention only
                </label>
                <label className="admin-filter">
                  <input
                    type="checkbox"
                    checked={noTestOnly}
                    onChange={(event) => setNoTestOnly(event.target.checked)}
                  />
                  Not taken a test
                </label>
                <span className="edupath-skill-count">
                  {filteredStudents.length} shown
                </span>
              </div>
            </div>

            <table className="admin-student-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Current course</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th>Test</th>
                  <th>This week</th>
                  <th>Last active</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="admin-student-row"
                    tabIndex={0}
                    onClick={() => setSelectedId(student.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedId(student.id)
                      }
                    }}
                  >
                    <td>
                      <strong>{student.name}</strong>
                      <br />
                      <small>{student.email}</small>
                    </td>
                    <td>{student.currentCourse}</td>
                    <td>
                      <div className="edupath-small-progress">
                        <span>
                          <i style={{ width: `${student.roadmapProgress}%` }} />
                        </span>
                        <small>
                          {student.roadmapProgress}% ·{' '}
                          {student.completedMilestones}/
                          {student.totalMilestones}
                        </small>
                      </div>
                    </td>
                    <td>
                      <RiskBadge risk={student.risk} />
                    </td>
                    <td>
                      <TestBadge tests={student.tests} />
                    </td>
                    <td>{formatHours(student.weeklyStudySeconds)}</td>
                    <td>{formatDate(student.lastActive)}</td>
                    <td>{formatDate(student.joinedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {selectedId && (
        <div
          className="edupath-modal-backdrop"
          onClick={() => setSelectedId(null)}
        >
          <section
            className="edupath-profile-modal admin-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Student details"
            onClick={(event) => event.stopPropagation()}
          >
            {detailLoading ? (
              <p>Loading…</p>
            ) : detailError ? (
              <p className="login-error" role="alert">
                {detailError}
              </p>
            ) : detail ? (
              <StudentDetail detail={detail} />
            ) : null}

            <div className="edupath-profile-form-actions">
              <button
                className="edupath-cancel-button"
                type="button"
                onClick={() => setSelectedId(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {showPassword && (
        <ChangePasswordModal onClose={() => setShowPassword(false)} />
      )}
    </div>
  )
}

export default AdminDashboard
