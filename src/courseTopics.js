// Learning content for each roadmap step: description and important topics.
// Steps from "Explore skills" have hand-written content. Steps made with
// "Generate roadmap" get content that matches the chosen level.

export const milestoneTopics = {
  "Learn semantic HTML": [
    "Headings and page landmarks",
    "Links and images with alt text",
    "Forms and input types",
    "Lists and tables"
  ],
  "Practice responsive CSS": [
    "The box model",
    "Flexbox",
    "CSS Grid",
    "Media queries",
    "Relative units (rem, %, vw)"
  ],
  "Build a responsive page": [
    "Mobile-first layout",
    "A navigation bar",
    "Testing on different screen sizes"
  ],
  "Learn JavaScript basics": [
    "Variables (let, const)",
    "Data types",
    "Operators",
    "Conditions and loops"
  ],
  "Work with functions and arrays": [
    "Functions and arrow functions",
    "Array methods (map, filter, reduce)",
    "Objects",
    "Scope"
  ],
  "Build an interactive feature": [
    "Selecting DOM elements",
    "Event listeners",
    "Updating the page",
    "Debugging with DevTools"
  ],
  "Build React components": [
    "JSX",
    "Props",
    "Component composition",
    "Rendering lists with keys"
  ],
  "Manage state and forms": [
    "useState",
    "Controlled inputs",
    "Handling events",
    "useEffect basics"
  ],
  "Build a React feature": [
    "Lifting state up",
    "Conditional rendering",
    "Fetching data from an API",
    "Organizing project files"
  ],
  "Create a repository": [
    "What Git and GitHub are",
    "git init and git clone",
    "The .gitignore file"
  ],
  "Practice commits and branches": [
    "git add and git commit",
    "Creating and switching branches",
    "Merging",
    "Resolving conflicts"
  ],
  "Share your project": [
    "git push and git pull",
    "Remotes",
    "Writing a README",
    "Pull requests"
  ],
  "Learn Python fundamentals": [
    "Variables and data types",
    "Operators",
    "if / elif / else",
    "for and while loops"
  ],
  "Use functions and collections": [
    "Functions and parameters",
    "Lists",
    "Dictionaries",
    "Tuples and sets"
  ],
  "Build a small Python program": [
    "Modules and imports",
    "Reading and writing files",
    "Error handling (try / except)",
    "Virtual environments"
  ],
  "Create Flask routes": [
    "Routes and HTTP methods",
    "Returning JSON",
    "Reading request data",
    "Error responses and status codes"
  ],
  "Store data with SQLite": [
    "Tables and data types",
    "INSERT, SELECT, UPDATE",
    "Parameterized queries",
    "Primary keys"
  ],
  "Connect the API and database": [
    "Opening and closing connections",
    "Sessions and password hashing",
    "CORS",
    "Testing with the frontend"
  ],
  "JavaScript Foundations": [
    "Variables, data types and operators",
    "Functions and arrays",
    "Objects and scope",
    "DOM and events"
  ],
  "React & UI Development": [
    "JSX and components",
    "Props and state",
    "Handling forms and events",
    "Fetching data with useEffect"
  ],
  "Build & Publish a Project": [
    "Planning features",
    "Building and testing the app",
    "Pushing code to GitHub",
    "Deploying the live site"
  ]
}

const generatedContent = {
  beginner: [
    {
      description: (g) =>
        `Get comfortable with the basics of ${g}: what it is, the key terms, and how to set up your tools.`,
      topics: (g) => [
        `What ${g} is and where it is used`,
        'Installing and setting up your tools',
        `Core ${g} terms and syntax`,
        'Running your first small example',
      ],
    },
    {
      description: (g) =>
        `Turn what you read into skill by solving small ${g} problems on your own.`,
      topics: () => [
        'Short daily exercises',
        'Common mistakes and how to fix them',
        'Reading error messages',
        'Using the official documentation',
      ],
    },
    {
      description: (g) =>
        `Combine everything into one small ${g} project you can show to others.`,
      topics: () => [
        'Choosing a small project idea',
        'Breaking it into small tasks',
        'Building and testing step by step',
        'Saving it on GitHub',
      ],
    },
  ],
  comfortable: [
    {
      description: (g) =>
        `Fill any gaps in your ${g} basics so the harder topics make sense.`,
      topics: (g) => [
        `${g} core concepts you only half remember`,
        'Writing cleaner, more readable code',
        'Debugging step by step',
        'Organizing code into reusable parts',
      ],
    },
    {
      description: (g) =>
        `Use ${g} on realistic problems, the kind you meet in real projects.`,
      topics: () => [
        'Solving problems from practice sites',
        'Working with files, data or APIs',
        'Writing simple tests',
        "Reading other people's code",
      ],
    },
    {
      description: (g) =>
        `Build a portfolio project that shows what you can do with ${g}.`,
      topics: () => [
        'Planning features and scope',
        'Project structure and clean code',
        'Testing and fixing bugs',
        'Writing a README and publishing on GitHub',
      ],
    },
  ],
  advanced: [
    {
      description: (g) =>
        `Go deeper into ${g}: advanced features, how things work underneath, and the trade-offs between approaches.`,
      topics: (g) => [
        `Advanced ${g} features`,
        'How it works under the hood',
        'Performance and optimization',
        'Idiomatic patterns and best practices',
      ],
    },
    {
      description: (g) =>
        `Pick an area of ${g} to specialize in and apply it to harder, real-world problems.`,
      topics: () => [
        'Choosing a specialization',
        'Design patterns and architecture',
        'Testing and quality tools',
        'Reading well-known open-source code',
      ],
    },
    {
      description: (g) =>
        `Build a production-quality ${g} project: well structured, tested, documented and deployed.`,
      topics: () => [
        'Architecture and project structure',
        'Automated tests',
        'Error handling and logging',
        'Deployment and monitoring',
      ],
    },
  ],
}

// Older saved roadmaps used this sentence as every step's description.
const OLD_GENERATED_TEXT = /^Step \d+: study this topic/i

export function isGeneratedStep(milestone) {
  return (
    milestone?.kind === 'generated' ||
    OLD_GENERATED_TEXT.test(milestone?.description || '')
  )
}

// Returns { description, topics } for one roadmap step.
export function getStepContent(milestone, index = 0, goal = '', level = 'beginner') {
  const name = goal || 'this subject'
  const stageIndex = Math.min(index, 2)

  const fromLevel = (stepLevel) => {
    const stages = generatedContent[stepLevel] || generatedContent.beginner
    const stage = stages[stageIndex]
    return {
      description: stage.description(name),
      topics: stage.topics(name),
    }
  }

  if (isGeneratedStep(milestone)) {
    return fromLevel(milestone.level || level)
  }

  const known = milestoneTopics[milestone?.title]
  const stored =
    Array.isArray(milestone?.topics) && milestone.topics.length > 0
      ? milestone.topics
      : null
  const fallback = fromLevel('beginner')

  return {
    description: milestone?.description || fallback.description,
    topics: stored || known || fallback.topics,
  }
}