import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import './exploreskills.css'
import { LEVELS, LEVEL_ORDER, TRACKS, skillCourses } from './skillCatalog'
import {
  recommendSkills,
  resolveCurrentSkill,
  scoreAll,
  searchSkills,
} from './recommender'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? '' : 'http://localhost:5000')

const SORTS = [
  { value: 'match', label: 'Best match' },
  { value: 'level', label: 'Level: easiest first' },
  { value: 'time', label: 'Time: lightest first' },
  { value: 'name', label: 'Name: A to Z' },
]

const SEARCH_IDEAS = ['Python', 'Machine learning', 'Web design', 'Database', 'Git']

const LEVEL_HINT = { Beginner: 'No experience needed', Intermediate: 'Some basics helpful', Advanced: 'Build on earlier skills' }

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function ExploreSkillsPage({
  onSelectCourse = () => {},
  currentTitle = '',
  currentSkill = null,
}) {
  const [serverBoosts, setServerBoosts] = useState({})
  const [track, setTrack] = useState('All')
  const [level, setLevel] = useState('All levels')
  const [sort, setSort] = useState('match')
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)

  // Optional signal from the backend. The page still works without it.
  useEffect(() => {
    let cancelled = false

    fetch(`${API_BASE_URL}/api/recommendations`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (cancelled) return
        const boosts = {}
        for (const item of result?.recommendations || []) boosts[item.number] = 1
        setServerBoosts(boosts)
      })
      .catch(() => {
        if (!cancelled) setServerBoosts({})
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Press "/" anywhere on the page to jump to search.
  useEffect(() => {
    function onKeyDown(event) {
      const tag = event.target?.tagName
      if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const current = useMemo(
    () => resolveCurrentSkill(currentTitle, currentSkill, skillCourses),
    [currentTitle, currentSkill]
  )

  const context = useMemo(
    () => ({ title: currentTitle, skill: current, boosts: serverBoosts }),
    [currentTitle, current, serverBoosts]
  )

  const recommendations = useMemo(
    () => recommendSkills(context, skillCourses, 3),
    [context]
  )

  const scores = useMemo(() => scoreAll(context, skillCourses), [context])

  const hasContext = Boolean(currentTitle.trim() || current)
  const term = query.trim()

  const searchHits = useMemo(
    () => (term ? new Map(searchSkills(term, skillCourses).map((hit) => [hit.skill.number, hit])) : null),
    [term]
  )

  const visibleSkills = useMemo(() => {
    let list = skillCourses.filter((skill) => {
      if (track !== 'All' && skill.track !== track) return false
      if (level !== 'All levels' && skill.level !== level) return false
      if (searchHits && !searchHits.has(skill.number)) return false
      return true
    })

    list = [...list]

    if (sort === 'level') {
      list.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.number.localeCompare(b.number))
    } else if (sort === 'time') {
      list.sort((a, b) => a.weeklyHours - b.weeklyHours || a.number.localeCompare(b.number))
    } else if (sort === 'name') {
      list.sort((a, b) => a.title.localeCompare(b.title))
    } else if (searchHits) {
      list.sort((a, b) => searchHits.get(b.number).score - searchHits.get(a.number).score)
    } else if (hasContext) {
      list.sort((a, b) => (scores.get(b.number)?.score ?? 0) - (scores.get(a.number)?.score ?? 0))
    }

    return list
  }, [track, level, sort, searchHits, hasContext, scores])

  const filtersActive = track !== 'All' || level !== 'All levels' || term !== ''

  function resetFilters() {
    setTrack('All')
    setLevel('All levels')
    setQuery('')
  }

  const trackCounts = useMemo(() => {
    const counts = { All: skillCourses.length }
    for (const skill of skillCourses) counts[skill.track] = (counts[skill.track] || 0) + 1
    return counts
  }, [])

  return (
    <div className="xp">
      <header className="xp-header" id="skills">
        <p className="edupath-eyebrow">EXPLORE SKILLS</p>
        <h1>Find your next skill</h1>
        <p>
          {skillCourses.length} guided courses. Choose one and EduPath turns it into your
          personal roadmap. Viewing a course never changes your roadmap.
          {hasContext && (
            <>
              {' '}
              You are learning <strong>{current?.title || currentTitle}</strong>. It stays your
              current course until you choose Set as current.
            </>
          )}
        </p>
      </header>

      {recommendations.length > 0 && (
        <section className="xp-rec" aria-labelledby="xp-rec-title">
          <div className="xp-rec-head">
            <h2 id="xp-rec-title">Recommended for you</h2>
            <span>
              {hasContext
                ? `Based on ${current?.title || currentTitle}`
                : 'Popular places to start'}
            </span>
          </div>

          <ul className="xp-rec-list">
            {recommendations.map(({ skill, score, reason }) => (
              <li className="xp-rec-row" key={skill.number}>
                <div className="xp-rec-info">
                  <strong>{skill.title}</strong>
                  <span>{reason}</span>
                </div>
                <span className="xp-rec-match">{Math.round(score * 100)}% match</span>
                <a className="xp-button xp-button-outline" href={skill.url} target="_blank" rel="noreferrer">
                  View course ↗
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="xp-toolbar" aria-label="Search and filter skills">
        <div className="xp-controls">
          <div className="xp-search">
            <span className="xp-search-icon"><SearchIcon /></span>
            <input
              ref={searchRef}
              type="search"
              placeholder="Search skills, tools or goals"
              aria-label="Search skills"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('')
              }}
            />
            {query && (
              <button className="xp-search-clear" type="button" aria-label="Clear search" onClick={() => setQuery('')}>
                ×
              </button>
            )}
          </div>

          <select aria-label="Filter by level" value={level} onChange={(event) => setLevel(event.target.value)}>
            {LEVELS.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>

          <select aria-label="Sort courses" value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>

        <div className="xp-tabs-row">
          <div className="xp-tabs" role="group" aria-label="Filter by track">
            {TRACKS.map((name) => (
              <button
                key={name}
                type="button"
                className={`xp-tab ${track === name ? 'active' : ''}`}
                aria-pressed={track === name}
                onClick={() => setTrack(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <p className="xp-count" aria-live="polite">
            {visibleSkills.length} of {skillCourses.length} courses
            {term && <> for “{term}”</>}
            {filtersActive && (
              <button className="xp-reset" type="button" onClick={resetFilters}>
                Reset
              </button>
            )}
          </p>
        </div>
      </section>

      {visibleSkills.length === 0 ? (
        <section className="xp-empty">
          <h3>No courses match your search</h3>
          <p>Try a broader word or check the spelling. You could also start with one of these:</p>
          <div className="xp-ideas">
            {SEARCH_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                className="xp-tab"
                onClick={() => {
                  resetFilters()
                  setQuery(idea)
                }}
              >
                {idea}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="xp-grid">
          {visibleSkills.map((skill) => {
            const isCurrent = current?.number === skill.number
            const rec = scores.get(skill.number)
            const showMatch = !isCurrent && hasContext && rec && rec.score >= 0.5 && !term
            const hit = searchHits?.get(skill.number)

            return (
              <article className={`xp-card ${isCurrent ? 'is-current' : ''}`} key={skill.number}>
                <div className="xp-card-top">
                  <span className="xp-track">{skill.track}</span>
                  {isCurrent && <span className="xp-tag xp-tag-current">Current course</span>}
                  {showMatch && <span className="xp-tag">{Math.round(rec.score * 100)}% match</span>}
                </div>

                <h3>{skill.title}</h3>
                <p className="xp-desc">{skill.description}</p>

                {hit && hit.matchedIn.length > 0 && (
                  <p className="xp-matched">Matched in {hit.matchedIn.join(', ')}</p>
                )}

                <dl className="xp-facts">
                  <div>
                    <dt>Level</dt>
                    <dd title={LEVEL_HINT[skill.level]}>{skill.level}</dd>
                  </div>
                  <div>
                    <dt>Time</dt>
                    <dd>{skill.weeklyHours} hrs / week</dd>
                  </div>
                  <div>
                    <dt>Steps</dt>
                    <dd>{skill.milestones.length} milestones</dd>
                  </div>
                </dl>

                <details className="xp-details">
                  <summary>What you will learn</summary>
                  <ol>
                    {skill.milestones.map((milestone) => (
                      <li key={milestone.title}>{milestone.title}</li>
                    ))}
                  </ol>
                  <a href={skill.url} target="_blank" rel="noreferrer">
                    {skill.course} <span aria-hidden="true">↗</span>
                  </a>
                </details>

                <div className="xp-course-actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a className="xp-button xp-button-outline" href={skill.url} target="_blank" rel="noreferrer">
                    View course ↗
                  </a>
                  <button
                    className="xp-button xp-button-primary"
                    type="button"
                    disabled={isCurrent}
                    onClick={() => onSelectCourse(skill)}
                  >
                    {isCurrent ? 'Current course' : 'Set as current'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ExploreSkillsPage
