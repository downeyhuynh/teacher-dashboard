import { classLabel, enrolledClassIds, subjectLabel } from './gradesStore'

/** Quizzes/tests at or above this percent do not need a retake. */
export const RETAKE_THRESHOLD = 0.7

/**
 * Upcoming work shown on the family portal Upcoming tab.
 * Matched to gradebook assignments by id when present; otherwise shown as a title-only item.
 */
export const UPCOMING_ASSIGNMENTS = [
  {
    id: 'city-research-project',
    title: 'City Research Project',
    subject: 'Science',
  },
  {
    id: 'module-3-topic-c-quiz',
    title: 'Module 3 Topic C Quiz',
    subject: 'Math',
  },
  {
    id: 'module-3-final-semester-test',
    title: 'Module 3 Final Semester Test',
    subject: 'Math',
    /** Fall back to Module 3 Test scores/presence when the semester final id is not in the book yet. */
    aliases: ['module-3-test'],
  },
]

function formatPoints(points) {
  const n = Number(points)
  if (!Number.isFinite(n)) return '—'
  return Number.isInteger(n) ? String(n) : String(n)
}

/**
 * Collect quiz/test retakes for a student (missing or below 70%).
 * @returns {{ Math: object[], Science: object[], total: number }}
 */
export function collectRetakes(student, data, lang = 'en') {
  const result = { Math: [], Science: [], total: 0 }
  if (!student) return result

  for (const classId of enrolledClassIds(student)) {
    const subject = subjectLabel(classId)
    if (subject !== 'Math' && subject !== 'Science') continue
    const classRecord = data?.classes?.[classId]
    if (!classRecord) continue
    const scores = student.classes?.[classId]?.scores || {}
    const label = classLabel(classId, lang)

    for (const assignment of classRecord.assignments || []) {
      if (assignment.category !== 'quiz' && assignment.category !== 'test') continue
      const score = scores[assignment.id]
      if (!score || score.excused) continue
      const max = Number(assignment.maxPoints) || 0
      if (!max) continue
      const missing = Boolean(score.missing) || score.points == null
      const pct = missing ? 0 : Number(score.points) / max
      if (!(missing || pct < RETAKE_THRESHOLD)) continue

      result[subject].push({
        key: `${classId}-${assignment.id}`,
        title: assignment.title,
        type: assignment.category === 'test' ? 'test' : 'quiz',
        className: label,
        score: missing
          ? null
          : `${formatPoints(score.points)}/${max} (${Math.round(pct * 1000) / 10}%)`,
        missing,
      })
      result.total += 1
    }
  }

  return result
}

/**
 * Upcoming assignments for subjects the student is enrolled in.
 * @returns {{ Math: object[], Science: object[], total: number }}
 */
export function collectUpcoming(student, data, lang = 'en') {
  const result = { Math: [], Science: [], total: 0 }
  if (!student) return result

  const enrolledSubjects = new Set(
    enrolledClassIds(student).map((classId) => subjectLabel(classId)),
  )

  for (const upcoming of UPCOMING_ASSIGNMENTS) {
    if (!enrolledSubjects.has(upcoming.subject)) continue

    const classIds = enrolledClassIds(student).filter(
      (classId) => subjectLabel(classId) === upcoming.subject,
    )
    let matchedTitle = upcoming.title
    let className = ''

    for (const classId of classIds) {
      const assignments = data?.classes?.[classId]?.assignments || []
      const ids = [upcoming.id, ...(upcoming.aliases || [])]
      const hit = assignments.find((a) => ids.includes(a.id))
      if (hit) {
        matchedTitle = hit.title === 'Module 3 Test' ? upcoming.title : hit.title
        className = classLabel(classId, lang)
        break
      }
      if (!className) className = classLabel(classId, lang)
    }

    result[upcoming.subject].push({
      key: `upcoming-${upcoming.id}`,
      title: matchedTitle,
      className,
      score: null,
    })
    result.total += 1
  }

  return result
}
