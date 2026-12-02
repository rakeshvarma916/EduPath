import { useState } from 'react'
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

function LoginPage({ onLogin }) {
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

  const isRegistering = mode === 'register'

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

        <p className="edupath-eyebrow">YOUR LEARNING JOURNEY</p>
        <h1>{isRegistering ? 'Create your account' : 'Welcome to EduPath'}</h1>
        <p className="login-intro">
          {isRegistering
            ? 'Create an account to save your learning progress.'
            : 'Sign in to continue to your personalized roadmap.'}
        </p>

        <form
          className="login-form"
          onSubmit={handleSubmit}
          autoComplete="on"
        >
          <div className="login-field">
            <label htmlFor="student-email">Email address</label>
            <input
              id="student-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="student-password">Password</label>
            <div className="login-password-field">
              <input
                id="student-password"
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
              <label htmlFor="student-confirm-password">
                Confirm password
              </label>
              <input
                id="student-confirm-password"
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

          {!isRegistering && (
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
              : isRegistering
                ? 'Create account'
                : 'Sign in'}
            {!submitting && <span> →</span>}
          </button>
        </form>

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
      </section>
    </main>
  )
}

export default LoginPage