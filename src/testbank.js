// The full question bank for the Test page: 12 questions for every course
// (4 per milestone). It joins the 6 questions in quizBank.js with the 6 extra
// ones in testBankExtra.js. Each question is
// [question, correct answer, wrong 1, wrong 2, wrong 3, explanation]
// and the correct answer is listed first; TestPage shuffles the options.

import { quizBank } from './quizBank'
import { extraBank } from './testbankextra'

export const testBank = Object.fromEntries(
  Object.entries(quizBank).map(([number, parts]) => [
    number,
    parts.map((part, index) => [...part, ...(extraBank[number]?.[index] || [])]),
  ])
)

export function hasTest(courseNumber) {
  return Array.isArray(testBank[courseNumber])
}