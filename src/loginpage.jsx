import { useRef, useState } from 'react'
import './App.css'

const MIN_PASSWORD_LENGTH = 8
const REMEMBERED_EMAIL_KEY = 'edupath-remembered-email'

function readRememberedEmail() {
  try {
    return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) || ''
  } catch {
    return ''
  }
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

function RoleIcon({ role }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  if (role === 'admin') {
    return (
      <svg {...common}>
        <path d="M12 3 5 6v5c0 4.4 2.9 8.2 7 9.5 4.1-1.3 7-5.1 7-9.5V6l-7-3Z" />
        <path d="m9.5 12 1.8 1.8 3.4-3.6" />
      </svg>
    )
  }

  return (
    <svg {...common}>
      <path d="m2.5 9.5 9.5-4.5 9.5 4.5-9.5 4.5-9.5-4.5Z" />
      <path d="M6.5 11.7V16c0 1.2 2.5 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.3" />
    </svg>
  )
}

// onLogin handles the student register/login flow (unchanged from before).
// onAdminLogin handles the admin flow: just { email, password }, no register.
function LoginPage({ onLogin, onAdminLogin }) {
  const [role, setRole] = useState(() => window.location.pathname.replace(/\/+$/, '') === '/admin' ? 'admin' : 'student')
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState(() => readRememberedEmail())
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(
    () => Boolean(readRememberedEmail())
  )
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const studentTabRef = useRef(null)
  const adminTabRef = useRef(null)

  const isAdmin = role === 'admin'
  const isRegistering = !isAdmin && mode === 'register'

  function switchRole(nextRole) {
    if (submitting || nextRole === role) return
    setRole(nextRole)
    setMode('login')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setError('')
  }

  // Arrow keys / Home / End move between the two tabs, as a tablist should.
  function handleRoleKeyDown(event) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return

    event.preventDefault()

    const nextRole =
      event.key === 'Home'
        ? 'student'
        : event.key === 'End'
          ? 'admin'
          : role === 'student'
            ? 'admin'
            : 'student'

    switchRole(nextRole)
    ;(nextRole === 'admin' ? adminTabRef : studentTabRef).current?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    setError('')

    if (isRegistering && password !== confirmPassword) {
      setError('Passwords do not match. Please type them again.')
      return
    }

    const normalizedEmail = email.trim()
    setSubmitting(true)

    try {
      if (isAdmin) {
        await onAdminLogin({ email: normalizedEmail, password })
      } else {
        if (!isRegistering) {
          try {
            if (rememberMe) {
              window.localStorage.setItem(
                REMEMBERED_EMAIL_KEY,
                normalizedEmail
              )
            } else {
              window.localStorage.removeItem(REMEMBERED_EMAIL_KEY)
            }
          } catch {
            // Sign-in can continue if browser storage is unavailable.
          }
        }

        await onLogin({
          email: normalizedEmail,
          password,
          rememberMe: isRegistering ? false : rememberMe,
          mode,
        })
      }
    } catch (submitError) {
      if (submitError instanceof TypeError) {
        setError(
          'Cannot reach the EduPath server. Make sure the backend is running and try again.'
        )
      } else {
        setError(
          submitError?.message || 'Something went wrong. Please try again.'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    if (submitting) return

    setMode(nextMode)
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setError('')
  }

  const passwordType = showPassword ? 'text' : 'password'

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <span className="edupath-brand-mark">E</span>
          <span>EduPath</span>
        </div>

        <div
          className="login-role-switch"
          role="tablist"
          aria-label="Choose how you sign in"
          data-active={role}
          onKeyDown={handleRoleKeyDown}
        >
          <span className="login-role-thumb" aria-hidden="true" />
          <button
            ref={studentTabRef}
            id="login-tab-student"
            type="button"
            role="tab"
            aria-selected={!isAdmin}
            aria-controls="login-panel"
            tabIndex={!isAdmin ? 0 : -1}
            className={!isAdmin ? 'active' : ''}
            onClick={() => switchRole('student')}
            disabled={submitting}
          >
            <RoleIcon role="student" />
            Student
          </button>
          <button
            ref={adminTabRef}
            id="login-tab-admin"
            type="button"
            role="tab"
            aria-selected={isAdmin}
            aria-controls="login-panel"
            tabIndex={isAdmin ? 0 : -1}
            className={isAdmin ? 'active' : ''}
            onClick={() => switchRole('admin')}
            disabled={submitting}
          >
            <RoleIcon role="admin" />
            Admin
          </button>
        </div>

        <div
          id="login-panel"
          role="tabpanel"
          aria-labelledby={isAdmin ? 'login-tab-admin' : 'login-tab-student'}
        >
        <p className="edupath-eyebrow">
          {isAdmin ? 'STAFF ACCESS' : 'YOUR LEARNING JOURNEY'}
        </p>
        <h1>
          {isAdmin
            ? 'Admin sign in'
            : isRegistering
              ? 'Create your account'
              : 'Welcome to EduPath'}
        </h1>
        <p className="login-intro">
          {isAdmin
            ? 'Sign in with an admin account to monitor student progress.'
            : isRegistering
              ? 'Create an account to save your learning progress.'
              : 'Sign in to continue to your personalized roadmap.'}
        </p>

        <form
          className="login-form"
          onSubmit={handleSubmit}
          autoComplete="on"
        >
          <div className="login-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder={isAdmin ? 'admin@edupath.com' : 'you@example.com'}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Password</label>
            <div className="login-password-field">
              <input
                id="login-password"
                name="password"
                type={passwordType}
                autoComplete={
                  isRegistering ? 'new-password' : 'current-password'
                }
                placeholder={
                  isRegistering
                    ? `At least ${MIN_PASSWORD_LENGTH} characters`
                    : 'Enter your password'
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={isRegistering ? MIN_PASSWORD_LENGTH : undefined}
                disabled={submitting}
                required
              />
              <button
                className="login-password-toggle"
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
                disabled={submitting}
              >
                <EyeIcon crossed={showPassword} />
              </button>
            </div>
          </div>

          {isRegistering && (
            <div className="login-field">
              <label htmlFor="login-confirm-password">
                Confirm password
              </label>
              <input
                id="login-confirm-password"
                name="confirmPassword"
                type={passwordType}
                autoComplete="new-password"
                placeholder="Type your password again"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={MIN_PASSWORD_LENGTH}
                disabled={submitting}
                required
              />
            </div>
          )}

          {!isAdmin && !isRegistering && (
            <label className="login-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                disabled={submitting}
              />
              Remember me
            </label>
          )}

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="edupath-primary-button login-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? 'Please wait…'
              : isAdmin
                ? 'Sign in'
                : isRegistering
                  ? 'Create account'
                  : 'Sign in'}
            {!submitting && <span> →</span>}
          </button>
        </form>

        {!isAdmin && (
          <p className="login-switch">
            {isRegistering ? 'Already have an account? ' : 'New to EduPath? '}
            <button
              className="login-switch-button"
              type="button"
              onClick={() => changeMode(isRegistering ? 'login' : 'register')}
              disabled={submitting}
            >
              {isRegistering ? 'Sign in' : 'Create account'}
            </button>
          </p>
        )}
        </div>
      </section>
    </main>
  )
}

export default LoginPage