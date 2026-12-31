// Turns a roadmap topic into a link to the best place to learn it.
//
// Known steps (from "Explore skills") are searched on their official docs
// (MDN, react.dev, git-scm, Python docs, Flask docs, SQLite). Steps made by
// "Generate roadmap" can be about any subject, so they get a general
// "<topic> tutorial" search instead.

const DOCS_BY_MILESTONE = {
  'Learn semantic HTML': ['developer.mozilla.org'],
  'Practice responsive CSS': ['developer.mozilla.org'],
  'Build a responsive page': ['developer.mozilla.org'],
  'Learn JavaScript basics': ['developer.mozilla.org'],
  'Work with functions and arrays': ['developer.mozilla.org'],
  'Build an interactive feature': ['developer.mozilla.org'],
  'JavaScript Foundations': ['developer.mozilla.org'],

  'Build React components': ['react.dev'],
  'Manage state and forms': ['react.dev'],
  'Build a React feature': ['react.dev'],
  'React & UI Development': ['react.dev'],

  'Create a repository': ['git-scm.com', 'docs.github.com'],
  'Practice commits and branches': ['git-scm.com', 'docs.github.com'],
  'Share your project': ['git-scm.com', 'docs.github.com'],

  'Learn Python fundamentals': ['docs.python.org'],
  'Use functions and collections': ['docs.python.org'],
  'Build a small Python program': ['docs.python.org'],

  'Create Flask routes': ['flask.palletsprojects.com'],
  'Store data with SQLite': ['sqlite.org', 'docs.python.org'],
  'Connect the API and database': ['flask.palletsprojects.com'],
}

export function getTopicUrl(topic, milestoneTitle = '', subject = '') {
  const sites = DOCS_BY_MILESTONE[milestoneTitle]

  const query = sites
    ? `${topic} (${sites.map((site) => `site:${site}`).join(' OR ')})`
    : `${subject && !topic.toLowerCase().includes(subject.toLowerCase()) ? `${subject} ` : ''}${topic} tutorial`

  return `https://www.google.com/search?q=${encodeURIComponent(query)}`
}