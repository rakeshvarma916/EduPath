import { useState } from 'react'
import './App.css'

const ACTIVITY_LABELS = [
  'No study time logged',
  'Less than 1 hour studied',
  '1 to 1.5 hours studied',
  '1.5 to 2 hours studied',
  '2+ hours studied',
]

function ProfilePanel({
  student,
  onSave,
  onLogout,
  compact = false,
  progressStats,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuTab, setMenuTab] = useState('profile')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(student)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)

  const initials = student.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const activity = progressStats?.activityWeeks || []

  function beginEditing() {
    setDraft(student)
    setSaveError('')
    setEditing(true)
    setMenuOpen(false)
  }

  function handleChange(event) {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
    setSaveError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaveError('')
    setSaving(true)

    try {
      const savedStudent = await onSave({
        ...draft,
        name: draft.name.trim(),
        email: draft.email.trim(),
        mobile: draft.mobile.trim(),
      })

      setDraft(savedStudent)
      setEditing(false)
    } catch (error) {
      setSaveError(error.message || 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  function handleLogoutClick() {
    setMenuOpen(false)
    onLogout()
  }

  return (
    <div className={`edupath-profile-wrap ${compact ? 'compact' : ''}`}>
      {compact ? (
        <button
          className="edupath-avatar small edupath-avatar-trigger"
          type="button"
          aria-label="Open profile menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {initials}
        </button>
      ) : (
        <div className="edupath-profile">
          <div className="edupath-avatar">{initials}</div>
          <div className="edupath-profile-text">
            <strong>{student.name}</strong>
            <span title={student.email}>{student.email}</span>
          </div>
          <button
            className="edupath-profile-menu"
            type="button"
            aria-label="Open profile menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            •••
          </button>
        </div>
      )}

      {menuOpen && (
        <div className="edupath-profile-dropdown edupath-profile-dropdown-tabs">
          <div
            className="edupath-profile-tabs"
            role="tablist"
            aria-label="Profile menu"
          >
            <button
              className={menuTab === 'profile' ? 'active' : ''}
              type="button"
              role="tab"
              aria-selected={menuTab === 'profile'}
              onClick={() => setMenuTab('profile')}
            >
              Profile
            </button>
            <button
              className={menuTab === 'progress' ? 'active' : ''}
              type="button"
              role="tab"
              aria-selected={menuTab === 'progress'}
              onClick={() => setMenuTab('progress')}
            >
              Progress
            </button>
          </div>

          {menuTab === 'profile' ? (
            <div className="edupath-profile-tab-content" role="tabpanel">
              <div className="edupath-profile-menu-details">
                <strong>{student.name}</strong>
                <span>{student.email}</span>
                <span>{student.mobile}</span>
              </div>

              <button
                className="edupath-profile-menu-action"
                type="button"
                onClick={beginEditing}
              >
                Edit details
              </button>
              <button
                className="edupath-profile-menu-action"
                type="button"
                onClick={handleLogoutClick}
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="edupath-profile-tab-content" role="tabpanel">
              <div className="edupath-profile-progress-stats">
                <article className="edupath-profile-stat-card">
                  <span>Roadmap progress</span>
                  <strong>{progressStats?.roadmapProgress ?? 0}%</strong>
                  <small>
                    {progressStats?.completedMilestones ?? 0} of{' '}
                    {progressStats?.totalMilestones ?? 0} milestones complete
                  </small>
                </article>

                <article className="edupath-profile-stat-card">
                  <span>Hours learned</span>
                  <strong>
                    {Number(progressStats?.hoursLearned ?? 0).toFixed(1)} hrs
                  </strong>
                  <small>This week</small>
                </article>
              </div>

              <section className="edupath-profile-activity">
                <div className="edupath-profile-activity-heading">
                  <strong>Study activity</strong>
                  <span>Last 12 weeks</span>
                </div>

                <div className="edupath-activity-grid edupath-profile-activity-grid">
                  {activity.flat().map((value, index) => (
                    <span
                      key={index}
                      className={`edupath-activity-cell level-${value}`}
                      title={ACTIVITY_LABELS[value] || ACTIVITY_LABELS[0]}
                    />
                  ))}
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
              </section>
            </div>
          )}
        </div>
      )}

      {editing && (
        <div className="edupath-modal-backdrop">
          <section
            className="edupath-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
          >
            <h2 id="profile-modal-title">Edit your details</h2>
            <p>Update the student information on your profile.</p>

            <form className="edupath-profile-form" onSubmit={handleSubmit}>
              <label>
                Student name
                <input
                  name="name"
                  value={draft.name}
                  onChange={handleChange}
                  required
                  disabled={saving}
                />
              </label>

              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  value={draft.email}
                  onChange={handleChange}
                  required
                  disabled={saving}
                />
              </label>

              <label>
                Mobile number
                <input
                  name="mobile"
                  type="tel"
                  value={draft.mobile || ''}
                  onChange={handleChange}
                  required
                  disabled={saving}
                />
              </label>

              {saveError && (
                <p className="edupath-profile-error" role="alert">
                  {saveError}
                </p>
              )}

              <div className="edupath-profile-form-actions">
                <button
                  className="edupath-cancel-button"
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  className="edupath-primary-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Save details'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default ProfilePanel