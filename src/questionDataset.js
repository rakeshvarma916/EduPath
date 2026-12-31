// The EduPath question dataset: every test question as one flat row, with the
// course, track, level, step and difficulty it belongs to. The test selector
// (testSelector.js) learns from these rows which questions are relevant to a
// learner's current course.
//
// Rows are built from testBank.js, so adding a question there adds a row here.
// A CSV copy of the same data is saved in question_dataset.csv.
//
// Columns: id, course, courseTitle, track, level, step, stepTitle, difficulty,
//          text, correct, wrong (3 wrong answers), explanation
//
// Difficulty: a course's steps get harder as they go, so step 1 = easy,
// step 2 = medium, step 3 = hard.

import { testBank } from './testbank'
import { skillCourses } from './skillCatalog'

export const DIFFICULTIES = ['easy', 'medium', 'hard']

export const questionDataset = skillCourses.flatMap((course) =>
  (testBank[course.number] || []).flatMap((part, step) =>
    part.map(([text, correct, w1, w2, w3, explanation = ''], i) => ({
      id: `${course.number}-${step + 1}-${i + 1}`,
      course: course.number,
      courseTitle: course.title,
      track: course.track,
      level: course.level,
      step,
      stepTitle: course.milestones[step]?.title || '',
      difficulty: DIFFICULTIES[Math.min(step, 2)],
      text,
      correct,
      wrong: [w1, w2, w3],
      explanation,
    }))
  )
)