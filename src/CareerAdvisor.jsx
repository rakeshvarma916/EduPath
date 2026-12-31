import { useState } from 'react'
import './careeradvisor.css'

function CareerAdvisor({ apiBaseUrl }) {
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function chooseFile(event) {
    const next = event.target.files?.[0] || null
    setResult(null)
    setError('')
    if (next && next.size > 5 * 1024 * 1024) {
      setFile(null)
      setError('Choose a file smaller than 5 MB.')
      event.target.value = ''
      return
    }
    setFile(next)
  }

  async function analyze(event) {
    event.preventDefault()
    if (!file || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    const body = new FormData()
    body.append('resume', file)
    try {
      const response = await fetch(apiBaseUrl + '/api/career/analyze', {
        method: 'POST',
        credentials: 'include',
        body,
      })
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('application/json') && !contentType.includes('+json')) {
        throw new Error(response.status === 404
          ? 'Resume service was not found. Restart the EduPath backend and try again.'
          : 'The backend returned an unexpected response. Check the backend and try again.')
      }
      const data = await response.json().catch(() => {
        throw new Error('The backend returned an unreadable response. Try again.')
      })
      if (!response.ok) throw new Error(data.error || 'Could not analyze the resume.')
      setResult(data)
    } catch (err) {
      setError(err.message === 'Failed to fetch'
        ? 'Cannot reach the backend. Please try again.'
        : err.message || 'Could not analyze the resume.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="edupath-panel career-advisor" aria-labelledby="career-title">
      <p className="edupath-eyebrow">CAREER ADVISOR</p>
      <h2 id="career-title">Resume and job recommendations</h2>
      <p>Upload a text-based resume to match your skills with roles and job opportunities.</p>
      <form className="career-upload" onSubmit={analyze}>
        <label htmlFor="career-resume">Resume file · PDF, DOCX or TXT · up to 5 MB</label>
        <input id="career-resume" type="file" accept=".pdf,.docx,.txt" onChange={chooseFile} disabled={loading} />
        <small>Your resume is processed on this server and is not saved. Job feeds are fetched without sending your resume.</small>
        <button className="edupath-primary-button" type="submit" disabled={!file || loading}>
          {loading ? 'Analyzing…' : 'Analyze resume'}
        </button>
      </form>
      {error && <p role="alert" className="career-error">{error}</p>}
      {result && (
        <div className="career-results" aria-live="polite">
          <h3>Suggested roles</h3>
          {result.roles.length === 0 && <p>No matching skills were detected. Try a resume with a clear skills section.</p>}
          <div className="career-role-grid">
            {result.roles.map((role, index) => (
              <article className="career-result-card" key={role.title}>
                {index === 0 && <small>Top match</small>}
                <h4>{role.title}</h4>
                <p>Similarity score {role.score}/100</p>
                <p><strong>Matched skills</strong> · {role.matchedSkills.join(', ')}</p>
                <p><strong>Skills to explore</strong> · {role.skillsToExplore.join(', ') || 'None from this profile'}</p>
              </article>
            ))}
          </div>
          {result.roles.length > 0 && (
            <>
              <h3>Job opportunities</h3>
              <p>
                Listings from <a href="https://remotive.com" target="_blank" rel="noreferrer">Remotive</a> and{' '}
                <a href="https://www.arbeitnow.com" target="_blank" rel="noreferrer">Arbeitnow</a>.
                Check location and experience requirements on each listing.
              </p>
              {result.unavailableSources?.length > 0 && (
                <p role="status">{result.unavailableSources.join(' and ')} temporarily unavailable. Other matches are still shown.</p>
              )}
              {result.jobs.length === 0 && <p>No matching listings found right now.</p>}
              <div className="career-job-list">
                {result.jobs.map((job) => (
                  <article className="career-result-card" key={job.id || job.url}>
                    <h4>{job.title}</h4>
                    <p>{job.company} · {job.location}</p>
                    <p>{job.workMode} · Related role · {job.matchedRole}</p>
                    <a href={job.url} target="_blank" rel="noreferrer">View on {job.source || 'Remotive'} ↗</a>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default CareerAdvisor

