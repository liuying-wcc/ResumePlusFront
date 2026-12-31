import { hasRichText } from '@/utils/sanitize'
import { skillsToHtml } from '@/utils/skills'

const text = (value) => (typeof value === 'string' ? value.trim() : '')
const array = (value) =>
  Array.isArray(value) ? value.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) : []
const hasText = (item, keys) => keys.some((key) => text(item[key]))

function normalizeRichBullets(list) {
  if (!Array.isArray(list)) return []
  return list
    .map((entry) => (typeof entry === 'string' ? entry : entry?.content || ''))
    .filter((html) => hasRichText(html))
}

function normalizeExperience(list) {
  return array(list)
    .map((x) => ({
      ...x,
      techStack: Array.isArray(x.techStack) ? x.techStack.map(text).filter(Boolean) : [],
      bullets: normalizeRichBullets(x.bullets),
    }))
    .filter(
      (x) =>
        hasText(x, ['company', 'role', 'department', 'startDate', 'endDate']) ||
        x.techStack.length ||
        x.bullets.length,
    )
}

export function normalizeResumeData(source = {}) {
  const basic = source.basic && typeof source.basic === 'object' ? source.basic : {}
  const summary = array(source.summary).filter((item) => hasRichText(skillsToHtml([item])))
  const edu = array(source.edu).filter((x) =>
    hasText(x, ['school', 'major', 'degree', 'studyType', 'startDate', 'endDate', 'gpa', 'rank', 'courses']),
  )
  const work = normalizeExperience(source.work)
  const intern = normalizeExperience(source.intern)
  const project = array(source.project)
    .map((x) => ({
      ...x,
      techStack: Array.isArray(x.techStack) ? x.techStack.map(text).filter(Boolean) : [],
      highlights: normalizeRichBullets(x.highlights),
    }))
    .filter(
      (x) =>
        hasText(x, ['name', 'role', 'link', 'startDate', 'endDate', 'description']) ||
        x.techStack.length ||
        x.highlights.length,
    )
  const opensource = array(source.opensource).filter(
    (x) => hasText(x, ['projectName', 'date', 'projectUrl', 'contributionUrl']) || hasRichText(x.description),
  )
  const skill = array(source.skill).filter((item) => hasRichText(skillsToHtml([item])))
  const honors = array(source.honors).filter((item) => hasRichText(skillsToHtml([item])))
  const custom = array(source.custom).filter((x) => text(x.title) || hasRichText(x.content))

  return { basic, summary, edu, work, intern, project, opensource, skill, honors, custom }
}

export function dateRange(start, end, language, { isCurrent = false, expectedGraduation = false } = {}) {
  const s = text(start).replace(/-/g, '.')
  let e = isCurrent
    ? language === 'en'
      ? 'Present'
      : '至今'
    : text(end).replace(/-/g, '.')
  if (e && language === 'en' && ['至今', '现在'].includes(e)) e = 'Present'
  if (e && !isCurrent && expectedGraduation) {
    e = language === 'en' ? `${e} (Expected)` : `${e}（预计）`
  }
  return [s, e].filter(Boolean).join(' — ')
}
