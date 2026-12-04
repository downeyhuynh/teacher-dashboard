import { useState } from 'react'
import { MarksReport } from './MarksReport'
import {
  classLabel,
  enrolledClassIds,
  subjectLabel,
  summarizeClass,
} from '../utils/gradesStore'
import { collectRetakes, collectUpcoming } from '../utils/retakes'
import { t, useLanguage } from '../utils/language'

function collectStudentWork(student, data, subject, lang) {
  const missing = []
  const classIds = enrolledClassIds(student).filter((classId) => subjectLabel(classId) === subject)
  for (const classId of classIds) {
    const classRecord = data.classes[classId]
    if (!classRecord) continue
    const summary = summarizeClass(student, classRecord)
    const label = classLabel(classId, lang)
    for (const assignment of summary.missing) {
      if (assignment.category === 'quiz' || assignment.category === 'test') continue
      missing.push({ key: `${classId}-${assignment.id}`, title: assignment.title, className: label })
    }
  }
  return { missing }
}

function WorkList({ items, emptyLabel, missingLabel }) {
  if (!items.length) return <p className="grades-empty">{emptyLabel}</p>
  return (
    <ul className="grades-score-list">
      {items.map((item) => (
        <li key={item.key}>
          <span>
            {item.typeLabel ? `${item.typeLabel}: ` : null}
            {item.title}
            {item.className ? <em className="grades-class-tag">{item.className}</em> : null}
          </span>
          <strong>{item.score || missingLabel}</strong>
        </li>
      ))}
    </ul>
  )
}

const SUBJECTS = ['Math', 'Science']

export function missingCounts(student, data) {
  const counts = { Math: 0, Science: 0 }
  if (!student) return { ...counts, total: 0 }
  for (const subject of SUBJECTS) {
    counts[subject] = collectStudentWork(student, data, subject).missing.length
  }
  return { ...counts, total: counts.Math + counts.Science }
}

function SubjectChips({ subject, setSubject, counts }) {
  const lang = useLanguage()
  return (
    <div className="grades-classes" role="tablist" aria-label={t(lang, 'subject')}>
      {SUBJECTS.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          aria-selected={subject === name}
          className={`tool-chip ${subject === name ? 'is-active' : ''}`}
          onClick={() => setSubject(name)}
        >
          {t(lang, name === 'Math' ? 'math' : 'science')}
          {typeof counts?.[name] === 'number' ? (
            <span className="missing-count">{counts[name]}</span>
          ) : null}
        </button>
      ))}
    </div>
  )
}

function HomeworkProgress({ student, data }) {
  const lang = useLanguage()
  const enrolled = enrolledClassIds(student)
  const [subject, setSubject] = useState(
    enrolled.some((classId) => subjectLabel(classId) === 'Math') ? 'Math' : 'Science',
  )
  const counts = missingCounts(student, data)
  const work = collectStudentWork(student, data, subject, lang)
  return (
    <>
      <SubjectChips subject={subject} setSubject={setSubject} counts={counts} />
      <div className="grade-report__block">
        <h4>
          {t(lang, 'missingWork')}
          <span className="missing-count">{work.missing.length}</span>
        </h4>
        <WorkList
          items={work.missing}
          emptyLabel={t(lang, 'none')}
          missingLabel={t(lang, 'missingMark')}
        />
      </div>
    </>
  )
}

function RetakeProgress({ student, data }) {
  const lang = useLanguage()
  const enrolled = enrolledClassIds(student)
  const [subject, setSubject] = useState(
    enrolled.some((classId) => subjectLabel(classId) === 'Math') ? 'Math' : 'Science',
  )
  const retakes = collectRetakes(student, data, lang)
  const items = (retakes[subject] || []).map((item) => ({
    ...item,
    typeLabel: item.type === 'test' ? t(lang, 'testLabel') : t(lang, 'quizLabel'),
  }))
  const counts = { Math: retakes.Math.length, Science: retakes.Science.length }

  return (
    <>
      <p className="grade-report__note">{t(lang, 'retakeHelp')}</p>
      <SubjectChips subject={subject} setSubject={setSubject} counts={counts} />
      <div className="grade-report__block">
        <h4>
          {t(lang, 'retakesNeeded')}
          <span className="missing-count">{items.length}</span>
        </h4>
        <WorkList
          items={items}
          emptyLabel={t(lang, 'noRetakes')}
          missingLabel={t(lang, 'missingMark')}
        />
      </div>
    </>
  )
}

function UpcomingProgress({ student, data }) {
  const lang = useLanguage()
  const enrolled = enrolledClassIds(student)
  const [subject, setSubject] = useState(
    enrolled.some((classId) => subjectLabel(classId) === 'Math') ? 'Math' : 'Science',
  )
  const upcoming = collectUpcoming(student, data, lang)
  const items = upcoming[subject] || []
  const counts = { Math: upcoming.Math.length, Science: upcoming.Science.length }

  return (
    <>
      <p className="grade-report__note">{t(lang, 'upcomingHelp')}</p>
      <SubjectChips subject={subject} setSubject={setSubject} counts={counts} />
      <div className="grade-report__block">
        <h4>
          {t(lang, 'upcomingAssignments')}
          <span className="missing-count">{items.length}</span>
        </h4>
        <WorkList
          items={items}
          emptyLabel={t(lang, 'noUpcoming')}
          missingLabel={t(lang, 'upcomingDue')}
        />
      </div>
    </>
  )
}

const TABS = [
  { id: 'homework', labelKey: 'homeworkTab' },
  { id: 'marks', labelKey: 'marksTab' },
  { id: 'retake', labelKey: 'retakeTab' },
  { id: 'upcoming', labelKey: 'upcomingTab' },
]

/** Family view: homework stays separate from category progress-report marks. */
export function StudentProgress({ student, data }) {
  const lang = useLanguage()
  const [tab, setTab] = useState('homework')
  if (!student) return null
  return (
    <section className="grade-report" aria-label={`${student.name} progress`}>
      <div className="grades-classes" role="tablist" aria-label={t(lang, 'reportSection')}>
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            className={`tool-chip ${tab === entry.id ? 'is-active' : ''}`}
            onClick={() => setTab(entry.id)}
          >
            {t(lang, entry.labelKey)}
          </button>
        ))}
      </div>
      {tab === 'marks' ? <MarksReport student={student} data={data} /> : null}
      {tab === 'homework' ? <HomeworkProgress student={student} data={data} /> : null}
      {tab === 'retake' ? <RetakeProgress student={student} data={data} /> : null}
      {tab === 'upcoming' ? <UpcomingProgress student={student} data={data} /> : null}
    </section>
  )
}
