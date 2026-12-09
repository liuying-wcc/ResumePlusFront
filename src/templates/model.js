import { hasRichText } from '@/utils/sanitize'
import { skillsToHtml } from '@/utils/skills'
const text = value => typeof value === 'string' ? value.trim() : ''
const array = value => Array.isArray(value) ? value.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : []
const hasText = (item, keys) => keys.some(key => text(item[key]))
export function normalizeResumeData(source = {}) {
  const work = array(source.work).filter(x => hasText(x, ['company', 'position', 'startDate', 'endDate']) || hasRichText(x.description))
  const edu = array(source.edu).filter(x => hasText(x, ['school', 'major', 'degree', 'studyType', 'startDate', 'endDate']))
  const project = array(source.project).map(x => ({ ...x, highlights: Array.isArray(x.highlights) ? x.highlights.filter(text) : [] })).filter(x => hasText(x, ['name', 'role', 'url']) || hasRichText(x.description) || x.highlights.length)
  const skill = array(source.skill).filter(item => hasRichText(skillsToHtml([item])))
  const custom = array(source.custom).filter(x => text(x.title) || hasRichText(x.content))
  const basic = source.basic && typeof source.basic === 'object' ? source.basic : {}
  return { basic, work, edu, project, skill, custom, honors: text(source.honors ?? source.educationHonors) }
}
export function dateRange(start, end, language) {
  return [text(start).replace(/-/g, '.'), (language === 'en' && ['至今', '现在'].includes(text(end)) ? 'Present' : text(end)).replace(/-/g, '.')].filter(Boolean).join(' — ')
}
