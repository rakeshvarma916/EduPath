import { useEffect, useState } from 'react'
import './AdminAnalytics.css'

function weekLabel(value) {
  return new Date(value + 'T12:00:00Z').toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', timeZone: 'UTC',
  })
}

export default function AdminAnalytics({ apiBaseUrl }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetch(apiBaseUrl + '/api/admin/analytics', {
      credentials: 'include', signal: controller.signal,
    }).then((response) => {
      if (!response.ok) throw new Error('Analytics request failed (' + response.status + ').')
      return response.json()
    }).then((result) => {
      if (!controller.signal.aborted) setData(result)
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err.message || 'Analytics could not be loaded.')
    })
    return () => controller.abort()
  }, [apiBaseUrl, revision])

  function retry() {
    setError('')
    setData(null)
    setRevision((value) => value + 1)
  }

  return <section className="admin-analytics" aria-labelledby="admin-analytics-title">
    <div className="admin-analytics-heading">
      <div>
        <p className="edupath-eyebrow">LEARNING ANALYTICS</p>
        <h2 id="admin-analytics-title">Analytics dashboard</h2>
      </div>
      <button type="button" onClick={retry}>Refresh</button>
    </div>
    {error ? <p role="alert">{error} Please refresh or sign in again.</p> : !data ?
      <p role="status">Loading analytics…</p> : <>
        <div className="admin-analytics-cards">
          {[
            ['Active students this week', data.activeStudents, 'Students with logged study time'],
            ['Average study hours', data.averageStudyHours == null ? '—' : data.averageStudyHours + ' hrs', 'Per active student this week'],
            ['Course completion rate', data.completionRate == null ? '—' : data.completionRate + '%', data.completedPlans + ' of ' + data.eligiblePlans + ' current plans complete'],
            ['Average test score', data.averageTestScore == null ? '—' : data.averageTestScore + '%', 'Latest test per student · ' + data.testStudents + ' students'],
          ].map(([label, value, detail]) => <article className="edupath-panel admin-analytics-card" key={label}>
            <p>{label}</p><strong>{value}</strong><small>{detail}</small>
          </article>)}
        </div>
        <section className="edupath-panel admin-analytics-block">
          <p className="edupath-eyebrow">LAST 8 WEEKS</p>
          <h3>Weekly performance</h3>
          <p>Average score of all test attempts each week. Weeks start Monday (UTC).</p>
          <div className="admin-week-chart">
            {data.weeklyPerformance.map((week) => <div className="admin-week-column" key={week.weekStart}>
              <strong>{week.average == null ? '—' : week.average + '%'}</strong>
              <div className="admin-week-track"><span style={{ height: (week.average || 0) + '%' }} /></div>
              <small>{weekLabel(week.weekStart)}</small>
            </div>)}
          </div>
        </section>
        <section className="edupath-panel admin-analytics-block">
          <p className="edupath-eyebrow">LEARNING SUPPORT</p>
          <h3>Most difficult topics</h3>
          <p>Topics below 75% correct across the last 8 weeks, ranked by accuracy.</p>
          {!data.difficultTopics.length ? <p>No topics below the threshold in this period.</p> :
            <div className="admin-topic-table">
              <table><thead><tr><th>Topic</th><th>Course</th><th>Accuracy</th><th>Answers</th></tr></thead>
                <tbody>{data.difficultTopics.map((topic) => <tr key={topic.course + ':' + topic.title}>
                  <td>{topic.title}</td><td>{topic.course || '—'}</td><td>{topic.percent}%</td><td>{topic.correct}/{topic.total}</td>
                </tr>)}</tbody>
              </table>
            </div>}
        </section>
      </>}
  </section>
}
