import './App.css'

const skillCourses = [
  {
    number: '01',
    title: 'HTML & Responsive CSS',
    level: 'Beginner',
    description: 'Structure web pages and make layouts work on phones and computers.',
    course: 'freeCodeCamp: Responsive Web Design',
    url: 'https://www.freecodecamp.org/learn/responsive-web-design-v9/',
    weeklyHours: 4,
    weeklySessions: 3,
    milestones: [
      { title: 'Learn semantic HTML', description: 'Structure a page with headings, links, forms, and sections.' },
      { title: 'Practice responsive CSS', description: 'Use CSS layouts to support different screen sizes.' },
      { title: 'Build a responsive page', description: 'Combine HTML and CSS in a small project.' },
    ],
  },
  {
    number: '02',
    title: 'JavaScript Foundations',
    level: 'Beginner',
    description: 'Learn variables, functions, arrays, and interactive page logic.',
    course: 'MDN: JavaScript and scripting',
    url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting',
    weeklyHours: 5,
    weeklySessions: 4,
    milestones: [
      { title: 'Learn JavaScript basics', description: 'Practice variables, values, and expressions.' },
      { title: 'Work with functions and arrays', description: 'Organize code and handle collections of data.' },
      { title: 'Build an interactive feature', description: 'Use JavaScript to respond to user actions.' },
    ],
  },
  {
    number: '03',
    title: 'React Components and State',
    level: 'Beginner',
    description: 'Build reusable screens that respond to user input.',
    course: 'React Learn',
    url: 'https://react.dev/learn',
    weeklyHours: 5,
    weeklySessions: 4,
    milestones: [
      { title: 'Build React components', description: 'Create reusable pieces of the interface.' },
      { title: 'Manage state and forms', description: 'Make the interface respond to user choices.' },
      { title: 'Build a React feature', description: 'Create a working page using components and state.' },
    ],
  },
  {
    number: '04',
    title: 'Git and GitHub',
    level: 'Beginner',
    description: 'Save project versions and learn the basics of GitHub.',
    course: 'GitHub Skills: Introduction to GitHub',
    url: 'https://github.com/skills/introduction-to-github',
    weeklyHours: 2,
    weeklySessions: 2,
    milestones: [
      { title: 'Create a repository', description: 'Set up a place to store your project.' },
      { title: 'Practice commits and branches', description: 'Save changes and try a separate work branch.' },
      { title: 'Share your project', description: 'Update your repository and describe your work.' },
    ],
  },
  {
    number: '05',
    title: 'Python Basics',
    level: 'Beginner',
    description: 'Learn Python syntax for backend development.',
    course: 'The Python Tutorial',
    url: 'https://docs.python.org/3/tutorial/',
    weeklyHours: 4,
    weeklySessions: 3,
    milestones: [
      { title: 'Learn Python fundamentals', description: 'Practice variables, values, and control flow.' },
      { title: 'Use functions and collections', description: 'Organize code and work with lists and dictionaries.' },
      { title: 'Build a small Python program', description: 'Apply the basics in a simple project.' },
    ],
  },
  {
    number: '06',
    title: 'Flask and SQLite',
    level: 'Beginner',
    description: 'Connect a Flask app to a database and save learning information.',
    course: 'Flask Tutorial: SQLite database',
    url: 'https://flask.palletsprojects.com/en/stable/tutorial/database/',
    weeklyHours: 4,
    weeklySessions: 3,
    milestones: [
      { title: 'Create Flask routes', description: 'Build endpoints that return information to the frontend.' },
      { title: 'Store data with SQLite', description: 'Create tables and save learning records.' },
      { title: 'Connect the API and database', description: 'Save and retrieve a learner’s roadmap.' },
    ],
  },
]

function ExploreSkillsPage({ onSelectCourse = () => {} }) {
  return (
    <section className="edupath-panel edupath-skills-panel" id="skills">
      <div className="edupath-section-heading">
        <div>
          <p className="edupath-eyebrow">EXPLORE SKILLS</p>
          <h2>Skills for your EduPath project</h2>
        </div>
        <span className="edupath-skill-count">{skillCourses.length} skills</span>
      </div>

      <p className="edupath-skills-intro">
        Choose a course to create a personal learning plan.
      </p>

      <div className="edupath-skill-grid">
        {skillCourses.map((skill) => (
          <article className="edupath-skill-card" key={skill.number}>
            <div className="edupath-skill-topline">
              <span className="edupath-skill-number">{skill.number}</span>
              <span className="edupath-skill-level">{skill.level}</span>
            </div>

            <h3>{skill.title}</h3>
            <p>{skill.description}</p>

            <div className="edupath-skill-course">
              <small>Suggested course</small>
              <a href={skill.url} target="_blank" rel="noreferrer">
                {skill.course} <span>↗</span>
              </a>
            </div>

            <button
              className="edupath-primary-button edupath-course-select"
              type="button"
              onClick={() => onSelectCourse(skill)}
            >
              Use this course <span>→</span>
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}

export default ExploreSkillsPage