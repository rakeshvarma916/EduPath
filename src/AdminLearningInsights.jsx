import { useEffect, useState } from 'react'
import './learninginsights.css'

const normalize = (value) => String(value || '').trim().toLowerCase()

export default function AdminLearningInsights({ apiBaseUrl, students, onSelectStudent }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [course, setCourse] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetch(apiBaseUrl + '/api/admin/course-insights', {
      credentials: 'include', signal: controller.signal,
    }).then((response) => {
      if (!response.ok) throw new Error('Unable to load course insights')
      return response.json()
    }).then((result) => {
      if (!controller.signal.aborted) setData(result)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Course insights could not be loaded.')
    })
    return () => controller.abort()
  }, [apiBaseUrl, reload])

  const courses = data?.courses || []
  const declines = data?.declines || []
  const options = new Map()
  courses.forEach((item) => options.set(normalize(item.title), item.title))
  students.forEach((student) => {
    if (student.currentCourse) options.set(normalize(student.currentCourse), student.currentCourse)
  })
  const attention = students.filter((student) => !course || normalize(student.currentCourse) === course)
    .map((student) => {
      const decline = declines.find((item) => item.studentId === student.id &&
        normalize(item.courseTitle) === normalize(student.currentCourse))
      const reasons = ['high', 'medium'].includes(student.risk?.level)
        ? [...(student.risk.reasons || [])] : []
      if (decline) reasons.push('Latest score fell from ' + decline.previous + '% to ' + decline.latest + '%.')
      return { student, reasons }
    }).filter((item) => item.reasons.length)

  return <div className="learning-admin-insights">
    <section className="edupath-panel learning-insights">
      <p className="edupath-eyebrow">COURSE INSIGHTS</p>
      <h2>Course performance</h2>
      <label className="learning-filter">Filter by course
        <select value={course} onChange={(event) => setCourse(event.target.value)}>
          <option value="">All courses</option>
          {[...options].map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      {error ? <p>{error} <button type="button" onClick={() => {
        setError(''); setData(null); setReload((value) => value + 1)
      }}>Retry</button></p> : !data ? <p>Loading insights…</p> :
        !courses.filter((item) => !course || normalize(item.title) === course).length
          ? <p>No test results for this course yet.</p>
          : courses.filter((item) => !course || normalize(item.title) === course).map((item) =>
            <div className="learning-score-row" key={item.title}>
              <strong>{item.title}</strong><span>{item.average}%</span>
              <div className="learning-score-track"><i style={{ width: item.average + '%' }} /></div>
              <small>{item.students} students · {item.attempts} attempts · latest score per student</small>
            </div>)}
    </section>
    <section className="edupath-panel learning-insights">
      <p className="edupath-eyebrow">STUDENT SUPPORT</p>
      <h2>Attention list</h2>
      <p>Students flagged by existing activity indicators or a score drop of at least 10 points.</p>
      {error ? <p>Refresh course insights to check score changes.</p> : !data ? <p>Loading…</p> :
        !attention.length ? <p>No students currently flagged for this filter.</p> :
        attention.map(({ student, reasons }) => <div className="learning-attention-row" key={student.id}>
          <strong>{student.name}</strong>
          <small>{student.currentCourse || 'No current course'}</small>
          <ul>{reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
          <button type="button" onClick={() => onSelectStudent(student.id)}>Review student</button>
        </div>)}
    </section>
  </div>
}
