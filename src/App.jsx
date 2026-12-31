import { useEffect, useRef, useState } from 'react'
import LoginPage from './loginpage'
import ProfilePanel from './profilepannel'
import ExploreSkillsPage from './ExploreSkillsPage'
import ProgressPage from './ProgressPage'
import TestPage from './testpage'
import PastCourses from './PastCourses'
import CurrentCourse from './CurrentCourse'
import AdminDashboard from './AdminDashboard'
import { getStepContent } from './courseTopics'
import './App.css'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? '' : 'http://localhost:5000')

const pageLabels = {
  overview: 'Overview',
  skills: 'Explore skills',
  progress: 'My progress',
  test: 'Test',
}

const startingMilestones = [
  {
    id: 'starter-javascript',
    number: '01',
    title: 'JavaScript Foundations',
    description: 'Build a strong base in the language of the web.',
    progress: 0,
    status: 'Start here',
  },
  {
    id: 'starter-react',
    number: '02',
    title: 'React & UI Development',
    description: 'Turn your skills into interactive interfaces.',
    progress: 0,
    status: 'Up next',
  },
  {
    id: 'starter-project',
    number: '03',
    title: 'Build & Publish a Project',
    description: 'Create a project you can add to your portfolio.',
    progress: 0,
    status: 'Coming soon',
  },
]

const MAX_PAST_COURSES = 20

const levelLabels = {
  beginner: 'New to this',
  comfortable: 'I know the basics',
  advanced: 'I have experience',
}

// Past courses come from localStorage, so only keep well-formed entries.
function sanitizePastCourses(value) {
  if (!Array.isArray(value)) return []

  return value
    .filter(
      (entry) =>
        entry &&
        typeof entry === 'object' &&
        typeof entry.id === 'string' &&
        typeof entry.title === 'string' &&
        Array.isArray(entry.roadmap)
    )
    .slice(0, MAX_PAST_COURSES)
}

function createMilestoneId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID()
  }

  return `milestone-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

// Gives every milestone a unique id. Plans saved before ids existed are
// upgraded here, and duplicate ids are replaced so keys never collide.
function withMilestoneIds(milestones) {
  const seen = new Set()

  return milestones.map((milestone) => {
    let id = milestone?.id

    if (typeof id !== 'string' || !id || seen.has(id)) {
      id = createMilestoneId()
    }

    seen.add(id)
    return { ...milestone, id }
  })
}

function getDailyStudyStorageKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `edupath-study-day-${year}-${month}-${day}`
}

function getWeeklyStudyStorageKey() {
  const weekStart = new Date()
  weekStart.setHours(0, 0, 0, 0)

  const daysSinceMonday = (weekStart.getDay() + 6) % 7
  weekStart.setDate(weekStart.getDate() - daysSinceMonday)

  const year = weekStart.getFullYear()
  const month = String(weekStart.getMonth() + 1).padStart(2, '0')
  const day = String(weekStart.getDate()).padStart(2, '0')

  return `edupath-study-seconds-${year}-${month}-${day}`
}

function getStudentIdentity(student) {
  return String(student?.email || student?.name || 'student')
    .trim()
    .toLowerCase()
}

function getLearningPlanStorageKey(student) {
  return `edupath-learning-plan-${encodeURIComponent(
    getStudentIdentity(student)
  )}`
}

// Each course keeps its own study time for the week, so the weekly goal
// follows the course the student is learning right now.
function getCourseStudyStorageKey(student, courseId) {
  const weekLabel = getWeeklyStudyStorageKey().replace(
    'edupath-study-seconds-',
    ''
  )

  return `edupath-course-seconds-${weekLabel}-${encodeURIComponent(
    getStudentIdentity(student)
  )}-${encodeURIComponent(courseId)}`
}

function makeCourseId(name) {
  return `course-${String(name).trim().toLowerCase()}`
}

function readCourseSeconds(courseKey, courseId, overallSeconds) {
  const stored = window.localStorage.getItem(courseKey)

  if (stored !== null) return Number(stored) || 0

  // Plans saved before per-course tracking keep this week's time.
  return courseId === 'starter' ? overallSeconds : 0
}

function loadRememberedAppData() {
  let student = null
  let plan = {}

  try {
    const savedStudent = window.localStorage.getItem(
      'edupath-remembered-student'
    )

    if (savedStudent) {
      const parsedStudent = JSON.parse(savedStudent)

      if (
        parsedStudent &&
        typeof parsedStudent.name === 'string' &&
        typeof parsedStudent.email === 'string'
      ) {
        student = parsedStudent
      }
    }
  } catch {
    student = null
  }

  if (student) {
    try {
      const savedPlan = window.localStorage.getItem(
        getLearningPlanStorageKey(student)
      )

      if (savedPlan) {
        const parsedPlan = JSON.parse(savedPlan)

        if (parsedPlan && typeof parsedPlan === 'object') {
          plan = parsedPlan
        }
      }
    } catch {
      plan = {}
    }
  }

  return { student, plan }
}

function getActivityWeeks() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const thisMonday = new Date(today)
  const daysSinceMonday = (today.getDay() + 6) % 7
  thisMonday.setDate(thisMonday.getDate() - daysSinceMonday)

  const firstMonday = new Date(thisMonday)
  firstMonday.setDate(firstMonday.getDate() - 11 * 7)

  return Array.from({ length: 12 }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, dayIndex) => {
      const date = new Date(firstMonday)
      date.setDate(firstMonday.getDate() + weekIndex * 7 + dayIndex)

      if (date > today) return 0

      const seconds =
        Number(window.localStorage.getItem(getDailyStudyStorageKey(date))) || 0

      if (seconds <= 0) return 0

      // Any study time counts as at least level 1, even under 30 minutes.
      return Math.max(1, Math.min(4, Math.floor(seconds / 1800)))
    })
  )
}

function App() {
  const [startupData] = useState(loadRememberedAppData)
  const savedPlan = startupData.plan || {}
  const initialHours = Number.parseFloat(savedPlan.hoursPerWeek) || 4

  const [goal, setGoal] = useState(savedPlan.goal || 'Web development')
  const [level, setLevel] = useState(savedPlan.level || 'beginner')
  const [hoursPerWeek, setHoursPerWeek] = useState(
    String(savedPlan.hoursPerWeek || '4')
  )
  const [generatedGoal, setGeneratedGoal] = useState(
    savedPlan.generatedGoal || ''
  )
  const [roadmap, setRoadmap] = useState(
    Array.isArray(savedPlan.roadmap) && savedPlan.roadmap.length > 0
      ? withMilestoneIds(savedPlan.roadmap)
      : startingMilestones
  )

  const [pastCourses, setPastCourses] = useState(() =>
    sanitizePastCourses(savedPlan.pastCourses)
  )

  // Identifies the running course so study time can be tracked per course.
  const [courseId, setCourseId] = useState(savedPlan.courseId || 'starter')

  // The saved course that was just switched away from, so it can be highlighted.
  const [lastArchivedId, setLastArchivedId] = useState(null)

  // A saved profile is only a cache. Flask must confirm the session first.
  const [student, setStudent] = useState(null)
  const [rememberLogin, setRememberLogin] = useState(false)
  const [sessionChecking, setSessionChecking] = useState(true)

  // The signed-in admin, if any. Admin and student sessions are mutually
  // exclusive - signing into one never carries over into the other.
  const [admin, setAdmin] = useState(null)

  const [activePage, setActivePage] = useState('overview')
  const [selectedCourse, setSelectedCourse] = useState(
    savedPlan.selectedCourse || null
  )
  const [weeklySessionGoal, setWeeklySessionGoal] = useState(
    Number(savedPlan.weeklySessionGoal) ||
      Math.max(1, Math.round(initialHours * 2))
  )
  const [weeklyStudySeconds, setWeeklyStudySeconds] = useState(0)
  const [courseStudySeconds, setCourseStudySeconds] = useState(0)
  const [planLoaded, setPlanLoaded] = useState(false)
  const [planLoadError, setPlanLoadError] = useState('')
  const [planSaveError, setPlanSaveError] = useState('')
  const [planSaveRetry, setPlanSaveRetry] = useState(0)
  const planRequest = useRef(null)
  const planBaseline = useRef(null)
  // Set when a new roadmap would replace one that already has progress.
  const [pendingReplace, setPendingReplace] = useState(null)

  async function applySavedPlan(studentData) {
    planRequest.current?.abort()
    const controller = new AbortController()
    planRequest.current = controller
    planBaseline.current = null
    setPlanLoaded(false)
    setPlanLoadError('')
    setPlanSaveError('')

    let plan = {}
    try {
      const response = await fetch(`${API_BASE_URL}/api/plan`, {
        credentials: 'include',
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Could not load your saved plan.')
      const result = await response.json()
      if (!Object.prototype.hasOwnProperty.call(result, 'plan') ||
          (result.plan !== null && (typeof result.plan !== 'object' || Array.isArray(result.plan)))) {
        throw new Error('The saved plan response was invalid.')
      }
      if (controller.signal.aborted) return

      let localPlan = null
      try {
        const key = getLearningPlanStorageKey(studentData)
        const cached = window.localStorage.getItem(key)
        if (cached) {
          localPlan = JSON.parse(cached)
          // Preserve the browser's previous copy before syncing server data.
          if (!window.localStorage.getItem(key + ':before-server-sync')) {
            window.localStorage.setItem(key + ':before-server-sync', cached)
          }
        }
      } catch {
        // Browser storage is optional.
      }
      if (result.plan !== null) {
        plan = result.plan
      } else if (localPlan && typeof localPlan === 'object' && !Array.isArray(localPlan)) {
        plan = localPlan
        planBaseline.current = '__local_plan__'
      }
    } catch {
      if (!controller.signal.aborted) {
        setPlanLoadError('Your saved plan could not be loaded. No changes will be saved until it loads.')
      }
      return
    }

    const parsedHours = Number.parseFloat(plan.hoursPerWeek)
    const savedHours =
      Number.isFinite(parsedHours) && parsedHours > 0 ? parsedHours : 4

    const parsedSessionGoal = Number(plan.weeklySessionGoal)
    const savedSessionGoal =
      Number.isFinite(parsedSessionGoal) && parsedSessionGoal > 0
        ? parsedSessionGoal
        : Math.max(1, Math.round(savedHours * 2))

    setGoal(plan.goal || 'Web development')
    setLevel(plan.level || 'beginner')
    setHoursPerWeek(String(plan.hoursPerWeek || '4'))
    setGeneratedGoal(plan.generatedGoal || '')
    setRoadmap(
      Array.isArray(plan.roadmap) && plan.roadmap.length > 0
        ? withMilestoneIds(plan.roadmap)
        : []
    )
    setSelectedCourse(plan.selectedCourse || null)
    setCourseId(plan.courseId || 'starter')
    setPastCourses(sanitizePastCourses(plan.pastCourses))
    setWeeklySessionGoal(savedSessionGoal)
    setPlanLoaded(true)
  }

  useEffect(() => {
    let cancelled = false

    async function checkSession() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/me`, {
          credentials: 'include',
        })

        if (!response.ok) return

        const result = await response.json()
        if (cancelled || !result.student) return

        const cachedStudent = startupData.student
        const hasMatchingCachedProfile =
          cachedStudent?.email?.toLowerCase() ===
          result.student.email?.toLowerCase()

        // The server is the source of truth. The local cache is only used
        // for the mobile number when the server does not send one.
        const account = {
          ...(hasMatchingCachedProfile ? cachedStudent : {}),
          ...result.student,
          mobile:
            result.student.mobile ??
            (hasMatchingCachedProfile ? cachedStudent.mobile || '' : ''),
        }

        setRememberLogin(hasMatchingCachedProfile)
        applySavedPlan(account)
        setStudent(account)
      } catch {
        // If Flask is unavailable, show the login page.
      } finally {
        if (!cancelled) {
          setSessionChecking(false)
        }
      }
    }

    checkSession()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!student) return

    let currentWeekKey = getWeeklyStudyStorageKey()
    let trackedSeconds =
      Number(window.localStorage.getItem(currentWeekKey)) || 0

    setWeeklyStudySeconds(trackedSeconds)

    let courseKey = getCourseStudyStorageKey(student, courseId)
    let courseSeconds = readCourseSeconds(courseKey, courseId, trackedSeconds)

    setCourseStudySeconds(courseSeconds)

    // Study time only counts while the tab is visible. null means paused.
    let lastTickAt = document.visibilityState === 'visible' ? Date.now() : null

    function saveElapsedTime() {
      if (lastTickAt === null) return

      const now = Date.now()
      const newWeekKey = getWeeklyStudyStorageKey()

      if (newWeekKey !== currentWeekKey) {
        currentWeekKey = newWeekKey
        trackedSeconds =
          Number(window.localStorage.getItem(currentWeekKey)) || 0
        lastTickAt = now
        setWeeklyStudySeconds(trackedSeconds)

        courseKey = getCourseStudyStorageKey(student, courseId)
        courseSeconds = readCourseSeconds(courseKey, courseId, trackedSeconds)
        setCourseStudySeconds(courseSeconds)
        return
      }

      const secondsToAdd = Math.floor((now - lastTickAt) / 1000)
      if (secondsToAdd < 1) return

      lastTickAt += secondsToAdd * 1000
      trackedSeconds += secondsToAdd

      window.localStorage.setItem(currentWeekKey, String(trackedSeconds))

      const dailyKey = getDailyStudyStorageKey()
      const dailySeconds =
        Number(window.localStorage.getItem(dailyKey)) || 0

      window.localStorage.setItem(
        dailyKey,
        String(dailySeconds + secondsToAdd)
      )

      // Send the increment to the server too, so admin "last active" /
      // "hours this week" stats reflect real study time, not just what's
      // cached in this one browser.
      fetch(`${API_BASE_URL}/api/study-time`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ seconds: secondsToAdd }),
      }).catch(() => {
        // Offline or backend down - localStorage still has it.
      })

      setWeeklyStudySeconds(trackedSeconds)

      courseSeconds += secondsToAdd
      window.localStorage.setItem(courseKey, String(courseSeconds))
      setCourseStudySeconds(courseSeconds)
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        // Save what was studied so far, then stop counting.
        saveElapsedTime()
        lastTickAt = null
      } else if (lastTickAt === null) {
        // Back on the tab: start counting from now, not from when it was hidden.
        lastTickAt = Date.now()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    const timerId = window.setInterval(saveElapsedTime, 10000)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.clearInterval(timerId)
      saveElapsedTime()
    }
  }, [student, courseId])

  useEffect(() => {
    const key = 'edupath-remembered-student'

    if (student && rememberLogin) {
      window.localStorage.setItem(key, JSON.stringify(student))
    } else if (!sessionChecking) {
      window.localStorage.removeItem(key)
    }
  }, [student, rememberLogin, sessionChecking])

  useEffect(() => {
    if (!student || !planLoaded) return

    const plan = {
      goal,
      level,
      hoursPerWeek,
      generatedGoal,
      roadmap,
      selectedCourse,
      weeklySessionGoal,
      pastCourses,
      courseId,
    }

    window.localStorage.setItem(
      getLearningPlanStorageKey(student),
      JSON.stringify(plan)
    )
  }, [
    student,
    planLoaded,
    goal,
    level,
    hoursPerWeek,
    generatedGoal,
    roadmap,
    selectedCourse,
    weeklySessionGoal,
    pastCourses,
    courseId,
  ])

  // Mirrors the effect above, but sends the plan to the server (debounced by
  // a second) so admin can see real progress instead of only localStorage.
  useEffect(() => {
    if (!student || !planLoaded) return

    const plan = {
      goal,
      level,
      hoursPerWeek,
      generatedGoal,
      roadmap,
      selectedCourse,
      weeklySessionGoal,
      pastCourses,
      courseId,
    }

    const serialized = JSON.stringify(plan)
    if (planBaseline.current === null) {
      planBaseline.current = serialized
      return
    }
    if (planBaseline.current === serialized) return

    const owner = planRequest.current
    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/plan`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: serialized,
        })
        if (!response.ok) throw new Error('Save failed')
        const result = await response.json()
        if (owner !== planRequest.current || owner?.signal.aborted) return
        if (result.preserved) {
          setPlanSaveError('Your existing saved plan was protected. Reload to see it.')
          return
        }
        planBaseline.current = serialized
        setPlanSaveError('')
      } catch {
        if (owner === planRequest.current && !owner?.signal.aborted) {
          setPlanSaveError('Your latest changes could not be saved. Please retry.')
        }
      }
    }, 1000)

    return () => window.clearTimeout(timeoutId)
  }, [
    student,
    planLoaded,
    goal,
    level,
    hoursPerWeek,
    generatedGoal,
    roadmap,
    selectedCourse,
    weeklySessionGoal,
    pastCourses,
    courseId,
    planSaveRetry,
  ])

  useEffect(() => {
    if (activePage !== 'overview') setLastArchivedId(null)
  }, [activePage])

  useEffect(() => {
    if (!pendingReplace) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') setPendingReplace(null)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [pendingReplace])

  const selectedCourseName = selectedCourse
    ? selectedCourse.title ||
      selectedCourse.name ||
      selectedCourse.skill ||
      selectedCourse.goal ||
      'Recommended course'
    : ''

  const weeklySessionsCompleted = Math.floor(courseStudySeconds / 1800)

  const weeklyGoalProgress =
    weeklySessionGoal > 0
      ? Math.min(
          100,
          Math.round((weeklySessionsCompleted / weeklySessionGoal) * 100)
        )
      : 0

  const trackedHours = Math.floor(courseStudySeconds / 3600)
  const trackedMinutes = Math.floor((courseStudySeconds % 3600) / 60)

  const sessionsRemaining = Math.max(
    0,
    weeklySessionGoal - weeklySessionsCompleted
  )

  const completedMilestones = roadmap.filter(
    (milestone) => Number(milestone.progress) >= 100
  ).length

  const roadmapProgress = roadmap.length
    ? Math.round(
        roadmap.reduce(
          (total, milestone) => total + Number(milestone.progress || 0),
          0
        ) / roadmap.length
      )
    : 0

  const hasRoadmapProgress = roadmap.some(
    (milestone) => Number(milestone.progress) > 0
  )

  const isStarterRoadmap = !selectedCourse && !generatedGoal
  const currentCourseTitle =
    selectedCourseName || generatedGoal || 'Starter roadmap'
  const nextMilestone =
    roadmap.find((milestone) => Number(milestone.progress) < 100) || null

  const weeklyGoalHours = weeklySessionGoal / 2
  const weeklyGoalHoursLabel = Number.isInteger(weeklyGoalHours)
    ? String(weeklyGoalHours)
    : weeklyGoalHours.toFixed(1)
  const weeklyGoalCopy = `${currentCourseTitle}: ${weeklyGoalHoursLabel} hours a week (${weeklySessionGoal} sessions). Study time is counted toward your current course while this tab is open.`

  const lastArchivedCourse = lastArchivedId
    ? pastCourses.find((course) => course.id === lastArchivedId)
    : null

  function showPastCourses() {
    document
      .getElementById('past-courses')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const replacementName =
    pendingReplace?.kind === 'course'
      ? pendingReplace.course.title ||
        pendingReplace.course.name ||
        'this course'
      : goal.trim()

  const profileProgress = {
    roadmapProgress,
    completedMilestones,
    totalMilestones: roadmap.length,
    hoursLearned: weeklyStudySeconds / 3600,
    activityWeeks: getActivityWeeks(),
  }

  async function handleLogin(loginData) {
    const endpoint = loginData.mode === 'register' ? 'register' : 'login'

    const response = await fetch(`${API_BASE_URL}/api/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        email: loginData.email,
        password: loginData.password,
        rememberMe: loginData.rememberMe,
      }),
    })

    let result = {}

    try {
      result = await response.json()
    } catch {
      result = {}
    }

    if (!response.ok) {
      throw new Error(result.error || 'Could not sign in. Please try again.')
    }

    if (!result.student) {
      throw new Error('The server did not return student details.')
    }

    const account = { ...result.student, mobile: result.student.mobile ?? '' }

    setRememberLogin(Boolean(loginData.rememberMe))
    applySavedPlan(account)
    setStudent(account)
  }

  // Admin sign-in is completely separate from the student session above -
  // it never touches `student`, localStorage plan caching, or study timers.
  async function handleAdminLogin({ email, password }) {
    const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })

    let result = {}

    try {
      result = await response.json()
    } catch {
      result = {}
    }

    if (!response.ok) {
      throw new Error(result.error || 'Could not sign in.')
    }

    if (!result.admin) {
      throw new Error('The server did not return admin details.')
    }

    setAdmin(result.admin)
  }

  async function handleAdminLogout() {
    try {
      await fetch(`${API_BASE_URL}/api/admin/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Clear the admin session locally even if Flask cannot be reached.
    } finally {
      setAdmin(null)
    }
  }

  async function handleProfileSave(profileData) {
    const response = await fetch(`${API_BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(profileData),
    })

    let result = {}

    try {
      result = await response.json()
    } catch {
      result = {}
    }

    if (!response.ok) {
      throw new Error(result.error || 'Could not save your profile.')
    }

    if (!result.student) {
      throw new Error('The server did not return your saved profile.')
    }

    const savedStudent = {
      ...result.student,
      mobile: result.student.mobile || '',
    }

    setStudent(savedStudent)
    return savedStudent
  }

  // Builds a saved copy of the roadmap that is about to be replaced.
  // Courses that were only opened from Explore skills, and the sample starter
  // roadmap, are not recorded unless the student made progress on them.
  function buildArchiveEntry(nextTitle = '') {
    const title = generatedGoal || selectedCourseName || 'Starter roadmap'

    const isStarterRoadmap = !generatedGoal && !selectedCourse
    const isOnlyExplored = Boolean(selectedCourse)

    if ((isStarterRoadmap || isOnlyExplored) && roadmapProgress === 0) {
      return null
    }

    const isSameAsNext =
      roadmapProgress === 0 &&
      nextTitle.trim().toLowerCase() === title.trim().toLowerCase()

    if (isSameAsNext) return null

    return {
      id: createMilestoneId(),
      title,
      goal,
      level,
      hoursPerWeek,
      generatedGoal,
      selectedCourse,
      weeklySessionGoal,
      courseId,
      roadmap,
      progress: roadmapProgress,
      completedMilestones,
      totalMilestones: roadmap.length,
      savedAt: new Date().toISOString(),
    }
  }

  function handleSelectCourse(course) {
    if (!course || typeof course !== 'object') return

    // Explore Skills is for browsing. If there's already progress on the
    // current roadmap, clicking a course here should never silently
    // discard it or interrupt with a confirmation popup - just open the
    // course link, the same as any other link on the page.
    if (hasRoadmapProgress) {
      if (course.url) {
        window.open(course.url, '_blank', 'noopener,noreferrer')
      }
      return
    }

    applyCourse(course)
  }

  function applyCourse(course) {
    const courseName =
      course.title ||
      course.name ||
      course.skill ||
      course.goal ||
      'Recommended course'

    const archived = buildArchiveEntry(courseName)

    if (archived) {
      setPastCourses((current) =>
        [archived, ...current].slice(0, MAX_PAST_COURSES)
      )
    }

    setLastArchivedId(archived ? archived.id : null)

    const parsedHours = Number.parseFloat(
      course.weeklyHours ?? course.hoursPerWeek ?? 4
    )
    const recommendedHours =
      Number.isFinite(parsedHours) && parsedHours > 0 ? parsedHours : 4

    const recommendedSessions = Math.max(
      1,
      Math.round(recommendedHours * 2)
    )

    const courseMilestones =
      course.milestones || course.modules || course.weeks || []

    const milestonesToUse =
      Array.isArray(courseMilestones) && courseMilestones.length > 0
        ? courseMilestones
        : [
            {
              title: `Start learning ${courseName}`,
              description:
                'Follow the first lessons in the recommended course and note the key ideas.',
            },
            {
              title: 'Practice what you learn',
              description:
                'Complete the course exercises and try the examples yourself.',
            },
            {
              title: `Build a small ${courseName} project`,
              description:
                'Use your new skills to create a small project you can share.',
            },
          ]

    const courseRoadmap = milestonesToUse.map((item, index) => {
      const milestone =
        typeof item === 'string' ? { title: item } : item || {}
      const progress = Math.min(
        100,
        Math.max(0, Number(milestone.progress) || 0)
      )

      return {
        id: createMilestoneId(),
        number: String(milestone.number || String(index + 1).padStart(2, '0')),
        title:
          milestone.title ||
          milestone.name ||
          milestone.topic ||
          `Learning step ${index + 1}`,
        description:
          milestone.description ||
          milestone.details ||
          milestone.task ||
          'Work through this part of the recommended course before moving to the next step.',
        topics: Array.isArray(milestone.topics)
          ? milestone.topics.filter((topic) => typeof topic === 'string')
          : [],
        progress,
        status:
          milestone.status ||
          (progress >= 100
            ? 'Completed'
            : progress > 0
              ? 'In progress'
              : index === 0
                ? 'Start here'
                : index === 1
                  ? 'Up next'
                  : 'Coming soon'),
      }
    })

    setSelectedCourse(course)
    setCourseId(makeCourseId(courseName))
    setGoal(courseName)
    setGeneratedGoal(courseName)
    setHoursPerWeek(String(recommendedHours))
    setWeeklySessionGoal(recommendedSessions)
    setRoadmap(courseRoadmap)
    setActivePage('overview')

    // This runs from a click handler, so the browser allows the new tab.
    if (course.url) {
      window.open(course.url, '_blank', 'noopener,noreferrer')
    }
  }

  function handleGenerate(event) {
    event.preventDefault()

    if (!goal.trim()) return

    if (hasRoadmapProgress) {
      setPendingReplace({ kind: 'generate' })
      return
    }

    applyGenerate()
  }

  function applyGenerate() {
    const chosenGoal = goal.trim()
    if (!chosenGoal) return

    const archived = buildArchiveEntry(chosenGoal)

    if (archived) {
      setPastCourses((current) =>
        [archived, ...current].slice(0, MAX_PAST_COURSES)
      )
    }

    setLastArchivedId(archived ? archived.id : null)

    const stagesByLevel = {
      beginner: [
        `${chosenGoal} Fundamentals`,
        `Guided ${chosenGoal} Practice`,
        `Build Your First ${chosenGoal} Project`,
      ],
      comfortable: [
        `Strengthen Your ${chosenGoal} Foundations`,
        `Apply ${chosenGoal} to Real Problems`,
        `Build a Portfolio ${chosenGoal} Project`,
      ],
      advanced: [
        `Advanced ${chosenGoal} Techniques`,
        `Specialize in ${chosenGoal}`,
        `Build a Production-Ready ${chosenGoal} Project`,
      ],
    }

    const stages = stagesByLevel[level] || stagesByLevel.beginner

    const updatedRoadmap = stages.map((title, index) => ({
      id: createMilestoneId(),
      number: String(index + 1).padStart(2, '0'),
      title,
      kind: 'generated',
      level,
      description: getStepContent(
        { kind: 'generated', level },
        index,
        chosenGoal,
        level
      ).description,
      progress: 0,
      status:
        index === 0 ? 'Start here' : index === 1 ? 'Up next' : 'Coming soon',
    }))

    const hours = Number.parseFloat(hoursPerWeek) || 4

    setSelectedCourse(null)
    setCourseId(makeCourseId(chosenGoal))
    setGeneratedGoal(chosenGoal)
    setRoadmap(updatedRoadmap)
    setWeeklySessionGoal(Math.max(1, Math.round(hours * 2)))
  }

  function handleRemovePastCourse(entryId) {
    setPastCourses((current) =>
      current.filter((course) => course.id !== entryId)
    )

    if (entryId === lastArchivedId) setLastArchivedId(null)
  }

  function handleResumeCourse(entryId) {
    const entry = pastCourses.find((course) => course.id === entryId)
    if (!entry) return

    // The course being left is saved too, so nothing is lost by switching.
    const archived = buildArchiveEntry(entry.title)

    setPastCourses((current) => {
      const remaining = current.filter((course) => course.id !== entryId)

      return archived
        ? [archived, ...remaining].slice(0, MAX_PAST_COURSES)
        : remaining
    })

    setLastArchivedId(archived ? archived.id : null)

    const savedHours = Number.parseFloat(entry.hoursPerWeek) || 4

    setRoadmap(withMilestoneIds(entry.roadmap))
    setGoal(entry.goal || entry.title)
    setLevel(entry.level || 'beginner')
    setHoursPerWeek(String(entry.hoursPerWeek || savedHours))
    setGeneratedGoal(entry.generatedGoal || '')
    setSelectedCourse(entry.selectedCourse || null)
    setCourseId(entry.courseId || makeCourseId(entry.title))
    setWeeklySessionGoal(
      Number(entry.weeklySessionGoal) || Math.max(1, Math.round(savedHours * 2))
    )
    setActivePage('overview')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function confirmReplace() {
    const pending = pendingReplace
    setPendingReplace(null)

    if (!pending) return

    if (pending.kind === 'course') {
      applyCourse(pending.course)
    } else {
      applyGenerate()
    }
  }

  function handleMilestoneComplete(milestoneId) {
    setRoadmap((currentRoadmap) =>
      currentRoadmap.map((milestone) =>
        milestone.id === milestoneId
          ? { ...milestone, progress: 100, status: 'Completed' }
          : milestone
      )
    )
  }

  async function handleLogout() {
    planRequest.current?.abort()
    planRequest.current = null
    planBaseline.current = null
    try {
      await fetch(`${API_BASE_URL}/api/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Clear the app state even if Flask cannot be reached.
    }

    setPendingReplace(null)
    setPastCourses([])
    setLastArchivedId(null)
    setCourseId('starter')
    setCourseStudySeconds(0)
    setStudent(null)
    setRememberLogin(false)
    setPlanLoaded(false)
    setGoal('Web development')
    setLevel('beginner')
    setHoursPerWeek('4')
    setGeneratedGoal('')
    setRoadmap(startingMilestones)
    setSelectedCourse(null)
    setWeeklySessionGoal(8)
    setActivePage('overview')
  }

  if (sessionChecking) {
    return (
      <main className="login-page">
        <section className="login-card">Checking your EduPath session…</section>
      </main>
    )
  }

  if (admin) {
    return <AdminDashboard admin={admin} onLogout={handleAdminLogout} />
  }

  if (!student) {
    return <LoginPage onLogin={handleLogin} onAdminLogin={handleAdminLogin} />
  }

  if (!planLoaded) {
    return (
      <main className="login-page">
        <section className="login-card">
          {planLoadError ? (
            <>
              <p role="alert">{planLoadError}</p>
              <button type="button" className="edupath-primary-button" onClick={() => applySavedPlan(student)}>Retry</button>
              <button type="button" onClick={handleLogout}>Log out</button>
            </>
          ) : <p role="status">Loading your saved learning plan…</p>}
        </section>
      </main>
    )
  }

  return (
    <div className="edupath-app">
      <aside className="edupath-sidebar">
        <div className="edupath-brand">
          <span className="edupath-brand-mark">E</span>
          <span>EduPath</span>
        </div>

        <p className="edupath-nav-label">LEARNING SPACE</p>

        <nav className="edupath-nav" aria-label="Main navigation">
          <button
            className={`edupath-nav-link ${
              activePage === 'overview' ? 'active' : ''
            }`}
            type="button"
            onClick={() => setActivePage('overview')}
          >
            Overview
          </button>

          <button
            className={`edupath-nav-link ${
              activePage === 'skills' ? 'active' : ''
            }`}
            type="button"
            onClick={() => setActivePage('skills')}
          >
            Explore skills
          </button>

          <button
            className={`edupath-nav-link ${
              activePage === 'progress' ? 'active' : ''
            }`}
            type="button"
            onClick={() => setActivePage('progress')}
          >
            My progress
          </button>
          <button
            className={`edupath-nav-link ${activePage === 'test' ? 'active' : ''}`}
            type="button"
            onClick={() => setActivePage('test')}
          >
            Test
          </button>
        </nav>

        <div className="edupath-sidebar-spacer" />

        <ProfilePanel
          student={student}
          onSave={handleProfileSave}
          onLogout={handleLogout}
          progressStats={profileProgress}
        />
      </aside>

      <main className="edupath-main" id="overview">
        {planSaveError && (
          <div role="alert" className="login-error">
            {planSaveError}{' '}
            <button type="button" onClick={() => setPlanSaveRetry((value) => value + 1)}>Retry save</button>
          </div>
        )}
        <header className="edupath-topbar">
          <span className="edupath-breadcrumb">
            Workspace / {pageLabels[activePage] || 'Overview'}
          </span>

          <div className="edupath-topbar-actions">
            <ProfilePanel
              student={student}
              onSave={handleProfileSave}
              onLogout={handleLogout}
              compact
              progressStats={profileProgress}
            />
          </div>
        </header>

        {activePage === 'skills' ? (
          <ExploreSkillsPage onSelectCourse={handleSelectCourse} />
        ) : activePage === 'progress' ? (
          <ProgressPage
            apiBaseUrl={API_BASE_URL}
            courseTitle={isStarterRoadmap ? '' : currentCourseTitle}
            roadmap={roadmap}
            roadmapProgress={roadmapProgress}
            completedMilestones={completedMilestones}
            weeklySessionsCompleted={weeklySessionsCompleted}
            weeklySessionGoal={weeklySessionGoal}
            weeklyGoalProgress={weeklyGoalProgress}
            trackedHours={trackedHours}
            trackedMinutes={trackedMinutes}
            sessionsRemaining={sessionsRemaining}
            activityWeeks={profileProgress.activityWeeks}
            weeklyGoalCopy={weeklyGoalCopy}
            onBackToOverview={() => setActivePage('overview')}
            onOpenTest={() => setActivePage('test')}
          />
        ) : activePage === 'test' ? (
          <TestPage
            key={courseId}
            apiBaseUrl={API_BASE_URL}
            courseId={courseId}
            studentKey={student.email}
            courseNumber={selectedCourse?.number || ''}
            courseTitle={currentCourseTitle}
            roadmap={roadmap}
            roadmapProgress={roadmapProgress}
            isStarter={isStarterRoadmap}
            onExplore={() => setActivePage('skills')}
            onBackToOverview={() => setActivePage('overview')}
          />
        ) : (
          <>
            <section className="edupath-welcome">
              <div>
                <p className="edupath-eyebrow">OVERVIEW</p>
                <h1>Welcome back, {student.name}</h1>
                <p className="edupath-subtitle">
                  Pick up where you left off.
                </p>
              </div>
            </section>

            <CurrentCourse
              title={currentCourseTitle}
              isStarter={isStarterRoadmap}
              levelLabel={
                isStarterRoadmap
                  ? ''
                  : selectedCourse?.level || levelLabels[level] || ''
              }
              weeklyHours={Number.parseFloat(hoursPerWeek) || 4}
              progress={roadmapProgress}
              completed={completedMilestones}
              total={roadmap.length}
              nextTitle={nextMilestone?.title || ''}
              url={selectedCourse?.url || ''}
              onExplore={() => setActivePage('skills')}
            />

            <form className="edupath-builder" onSubmit={handleGenerate}>
              <label htmlFor="learning-goal">What do you want to learn?</label>

              <div className="edupath-builder-row">
                <input
                  id="learning-goal"
                  type="text"
                  value={goal}
                  onChange={(event) => setGoal(event.target.value)}
                  placeholder="For example, data science"
                />
                <button className="edupath-primary-button" type="submit">
                  Generate roadmap <span>→</span>
                </button>
              </div>

              <div className="edupath-builder-options">
                <label htmlFor="skill-level">
                  Current experience
                  <select
                    id="skill-level"
                    value={level}
                    onChange={(event) => setLevel(event.target.value)}
                  >
                    <option value="beginner">New to this</option>
                    <option value="comfortable">I know the basics</option>
                    <option value="advanced">I have experience</option>
                  </select>
                </label>

                <label htmlFor="weekly-hours">
                  Study time per week
                  <select
                    id="weekly-hours"
                    value={hoursPerWeek}
                    onChange={(event) => {
                      const newHours = Number(event.target.value)
                      setHoursPerWeek(event.target.value)
                      setWeeklySessionGoal(Math.max(1, Math.round(newHours * 2)))
                    }}
                  >
                    {!['2', '4', '6', '8'].includes(hoursPerWeek) && (
                      <option value={hoursPerWeek}>
                        {hoursPerWeek} hours
                      </option>
                    )}
                    <option value="2">2 hours</option>
                    <option value="4">4 hours</option>
                    <option value="6">6 hours</option>
                    <option value="8">8 hours</option>
                  </select>
                </label>
              </div>

              <small>
                Enter a subject, such as web development or data science.
              </small>

              {generatedGoal && (
                <p className="edupath-builder-result">
                  Roadmap generated for <strong>{generatedGoal}</strong>. See it
                  below.
                </p>
              )}
            </form>

            {lastArchivedCourse && (
              <p className="edupath-switch-notice" role="status">
                <span>
                  Your previous course, <strong>{lastArchivedCourse.title}</strong>
                  , was saved to Past courses.
                </span>
                <button type="button" onClick={showPastCourses}>
                  View
                </button>
              </p>
            )}

            <div className="edupath-content-grid">
              <section className="edupath-panel" id="roadmap">
                <div className="edupath-section-heading">
                  <div>
                    <p className="edupath-eyebrow">YOUR PERSONAL PLAN</p>
                    <h2>Learning roadmap</h2>
                    {selectedCourseName && (
                      <p className="edupath-goal-copy">
                        This plan follows the recommended course:{' '}
                        {selectedCourseName}.
                      </p>
                    )}
                  </div>

                  {selectedCourse?.url && (
                    <a
                      href={selectedCourse.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open course <span>↗</span>
                    </a>
                  )}
                </div>

                <div className="edupath-roadmap-progress">
                  <span>
                    <strong>
                      {completedMilestones} of {roadmap.length}
                    </strong>{' '}
                    milestones complete
                  </span>
                  <strong>{roadmapProgress}%</strong>
                </div>

                <div className="edupath-progress-track">
                  <span style={{ width: `${roadmapProgress}%` }} />
                </div>

                <div className="edupath-milestones">
                  {roadmap.map((milestone, index) => {
                    const content = getStepContent(
                      milestone,
                      index,
                      generatedGoal || selectedCourseName,
                      level
                    )

                    return (
                    <article
                      className="edupath-milestone"
                      key={milestone.id}
                    >
                      <div className="edupath-milestone-number">
                        {milestone.number}
                      </div>

                      <div className="edupath-milestone-info">
                        <div className="edupath-milestone-title">
                          <h3>{milestone.title}</h3>
                          <span
                            className={`edupath-status ${
                              milestone.progress > 0 ? 'current' : ''
                            }`}
                          >
                            {milestone.status}
                          </span>
                        </div>

                        <p>{content.description}</p>

                        <div className="edupath-topics">
                          <span className="edupath-topics-label">Topics</span>
                          <ul>
                            {content.topics.map((topic) => (
                              <li key={topic}>{topic}</li>
                            ))}
                          </ul>
                        </div>

                        {milestone.progress > 0 && (
                          <div className="edupath-small-progress">
                            <span>
                              <i style={{ width: `${milestone.progress}%` }} />
                            </span>
                            <small>{milestone.progress}%</small>
                          </div>
                        )}
                      </div>

                      <button
                        className="edupath-milestone-complete"
                        type="button"
                        onClick={() =>
                          handleMilestoneComplete(milestone.id)
                        }
                        disabled={Number(milestone.progress) >= 100}
                      >
                        {Number(milestone.progress) >= 100
                          ? 'Completed'
                          : 'Mark complete'}
                      </button>
                    </article>
                    )
                  })}
                </div>
              </section>

              <aside
                className="edupath-panel edupath-goal-panel"
                id="progress"
              >
                <p className="edupath-eyebrow">THIS WEEK</p>
                <h2>Your weekly goal</h2>
                <p className="edupath-goal-copy">
                  {weeklyGoalCopy}
                </p>

                <div
                  className="edupath-goal-circle"
                  style={{ '--weekly-progress': `${weeklyGoalProgress}%` }}
                  aria-label={`${weeklySessionsCompleted} of ${weeklySessionGoal} weekly sessions completed`}
                >
                  <div>
                    <strong>{weeklySessionsCompleted}</strong>
                    <span>of {weeklySessionGoal} sessions</span>
                  </div>
                </div>

                <div className="edupath-goal-note">
                  <p>
                    <strong>
                      {sessionsRemaining === 0
                        ? 'Weekly goal completed.'
                        : `${sessionsRemaining} more ${
                            sessionsRemaining === 1 ? 'session' : 'sessions'
                          } to reach your goal.`}
                    </strong>
                    <br />
                    {sessionsRemaining === 0
                      ? 'Great work keeping your learning moving.'
                      : `Time tracked on this course this week: ${trackedHours}h ${trackedMinutes}m. One session counts for every 30 minutes.`}
                  </p>
                </div>
              </aside>
            </div>

            {pastCourses.length > 0 && (
              <PastCourses
                pastCourses={pastCourses}
                highlightedId={lastArchivedId}
                onResume={handleResumeCourse}
                onRemove={handleRemovePastCourse}
              />
            )}
          </>
        )}
      </main>

      {pendingReplace && (
        <div className="edupath-modal-backdrop">
          <section
            className="edupath-profile-modal edupath-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="replace-roadmap-title"
            aria-describedby="replace-roadmap-description"
          >
            <h2 id="replace-roadmap-title">Switch to a new roadmap?</h2>
            <p id="replace-roadmap-description">
              Your current roadmap is {roadmapProgress}% complete. It will be
              saved under Past courses with your progress, so you can resume it
              later. Then <strong>{replacementName}</strong> becomes your
              current roadmap.
            </p>

            <div className="edupath-profile-form-actions">
              <button
                className="edupath-cancel-button"
                type="button"
                onClick={() => setPendingReplace(null)}
                autoFocus
              >
                Keep current roadmap
              </button>
              <button
                className="edupath-primary-button"
                type="button"
                onClick={confirmReplace}
              >
                Save and switch
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
