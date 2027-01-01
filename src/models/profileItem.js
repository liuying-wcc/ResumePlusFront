import { stripHtml } from '@/constants/profileCategories'

/**
 * 基础简历（九类素材）业务模型：
 * 集中维护表单草稿初始化、按分类清洗提交数据，以及列表/素材选取共用的标题与摘要规则。
 */

/** @returns {Array<{id: string, content: string}>} */
export function cloneProfileBullets(list) {
  if (!Array.isArray(list) || !list.length) {
    return [{ id: `b-${Date.now()}`, content: '' }]
  }
  return list.map((b, i) => ({
    id: b.id || `b-${i}-${Date.now()}`,
    content: typeof b === 'string' ? b : b.content || '',
  }))
}

/** 创建基础简历表单空草稿 */
export function createEmptyProfileDraft() {
  return {
    content: '',
    school: '',
    major: '',
    degree: '',
    studyType: '',
    startDate: '',
    endDate: '',
    expectedGraduation: false,
    gpa: '',
    rank: '',
    courses: '',
    company: '',
    role: '',
    department: '',
    isCurrent: false,
    techStack: [],
    bullets: [{ id: `b-${Date.now()}`, content: '' }],
    name: '',
    link: '',
    description: '',
    highlights: [{ id: `h-${Date.now()}`, content: '' }],
    projectName: '',
    date: '',
    projectUrl: '',
    contributionUrl: '',
  }
}

/** 将素材记录回填至响应式草稿对象 */
export function fillProfileDraft(draft, item) {
  const data = item?.data || {}
  draft.content = data.content || ''
  draft.school = data.school || ''
  draft.major = data.major || ''
  draft.degree = data.degree || ''
  draft.studyType = data.studyType || ''
  draft.startDate = data.startDate || ''
  draft.endDate = data.endDate || ''
  draft.expectedGraduation = !!data.expectedGraduation
  draft.gpa = data.gpa || ''
  draft.rank = data.rank || ''
  draft.courses = data.courses || ''
  draft.company = data.company || ''
  draft.role = data.role || ''
  draft.department = data.department || ''
  draft.isCurrent = !!data.isCurrent
  draft.techStack = Array.isArray(data.techStack) ? [...data.techStack] : []
  draft.bullets = cloneProfileBullets(data.bullets)
  draft.name = data.name || ''
  draft.link = data.link || ''
  draft.description = data.description || ''
  draft.highlights = cloneProfileBullets(data.highlights)
  draft.projectName = data.projectName || ''
  draft.date = data.date || ''
  draft.projectUrl = data.projectUrl || ''
  draft.contributionUrl = data.contributionUrl || ''
}

/** 按分类清洗并组装提交给后端的素材 data */
export function buildProfilePayloadData(category, draft) {
  switch (category) {
    case 'info':
      return {
        name: (draft.name || '').trim(),
        city: (draft.city || '').trim(),
        phone: (draft.phone || '').trim(),
        email: (draft.email || '').trim(),
      }
    case 'summary':
    case 'honors':
      return { content: draft.content }
    case 'skills':
      return { name: (draft.name || '').trim(), content: draft.content }
    case 'education':
      return {
        school: (draft.school || '').trim(),
        major: (draft.major || '').trim(),
        degree: draft.degree || '',
        studyType: draft.studyType || '',
        startDate: draft.startDate || '',
        endDate: draft.endDate || '',
        expectedGraduation: !!draft.expectedGraduation,
        gpa: (draft.gpa || '').trim(),
        rank: (draft.rank || '').trim(),
        courses: (draft.courses || '').trim(),
      }
    case 'work':
    case 'intern':
      return {
        company: (draft.company || '').trim(),
        role: (draft.role || '').trim(),
        department: (draft.department || '').trim(),
        startDate: draft.startDate || '',
        endDate: draft.isCurrent ? '' : draft.endDate || '',
        isCurrent: !!draft.isCurrent,
        techStack: Array.isArray(draft.techStack) ? [...draft.techStack] : [],
        bullets: (draft.bullets || []).filter((b) => stripHtml(b.content)),
      }
    case 'project':
      return {
        name: (draft.name || '').trim(),
        role: (draft.role || '').trim(),
        startDate: draft.startDate || '',
        endDate: draft.isCurrent ? '' : draft.endDate || '',
        isCurrent: !!draft.isCurrent,
        link: (draft.link || '').trim(),
        techStack: Array.isArray(draft.techStack) ? [...draft.techStack] : [],
        description: (draft.description || '').trim(),
        highlights: (draft.highlights || []).filter((b) => stripHtml(b.content)),
      }
    case 'opensource':
      return {
        projectName: (draft.projectName || '').trim(),
        date: draft.date || '',
        projectUrl: (draft.projectUrl || '').trim(),
        contributionUrl: (draft.contributionUrl || '').trim(),
        description: draft.description,
      }
    default:
      return {}
  }
}

/** 格式化起止年月 */
export function formatProfilePeriod(data) {
  if (!data) return ''
  const start = data.startDate || ''
  const end = data.isCurrent
    ? '至今'
    : data.endDate
      ? data.expectedGraduation
        ? `${data.endDate}（预计）`
        : data.endDate
      : ''
  if (start && end) return `${start} — ${end}`
  return start || end
}

/** 提取素材列表/选材卡片的主标题 */
export function getProfileItemTitle(item, { separator = ' / ', compactRich = true } = {}) {
  const d = item?.data || {}
  switch (item?.category) {
    case 'summary':
    case 'honors': {
      if (!compactRich) return item.category === 'summary' ? '个人总结' : '荣誉与证书'
      const text = stripHtml(d.content)
      return text.length > 48 ? `${text.slice(0, 48)}…` : text || '未填写内容'
    }
    case 'education':
      return [d.school, d.major].filter(Boolean).join(separator) || '未填写教育经历'
    case 'work':
    case 'intern':
      return [d.company, d.role].filter(Boolean).join(separator) || '未填写经历'
    case 'project':
      return [d.name, d.role].filter(Boolean).join(separator) || '未填写项目'
    case 'skills': {
      if (d.name) return d.name
      if (!compactRich) return '专业技能'
      const text = stripHtml(d.content)
      return text.length > 36 ? `${text.slice(0, 36)}…` : text || '专业技能'
    }
    case 'opensource':
      return d.projectName || '开源贡献'
    default:
      return '履历素材'
  }
}

/** 提取基础简历列表折叠行副标题 */
export function getProfileItemSubtitle(item) {
  const d = item?.data || {}
  if (item?.category === 'education') {
    return [d.degree, formatProfilePeriod(d)].filter(Boolean).join(' · ')
  }
  if (item?.category === 'work' || item?.category === 'intern') {
    const count = d.bullets?.length || 0
    return [formatProfilePeriod(d), count ? `${count} 条成果` : ''].filter(Boolean).join(' · ')
  }
  if (item?.category === 'project') {
    const count = d.highlights?.length || 0
    return [formatProfilePeriod(d), count ? `${count} 条亮点` : ''].filter(Boolean).join(' · ')
  }
  if (item?.category === 'opensource') {
    return d.date || ''
  }
  return ''
}

/** 提取编辑器素材选取面板的摘要预览 */
export function getProfileItemPreview(item) {
  const d = item?.data || {}
  if (item?.category === 'education') {
    return [d.degree, d.studyType, d.startDate && d.endDate ? `${d.startDate}–${d.endDate}` : '']
      .filter(Boolean)
      .join(' · ')
  }
  if (item?.category === 'work' || item?.category === 'intern') {
    const firstBullet = d.bullets?.[0]?.content ? stripHtml(d.bullets[0].content) : ''
    return firstBullet || (d.techStack?.length ? d.techStack.join(' / ') : '工作/实习经历')
  }
  if (item?.category === 'project') {
    return stripHtml(d.description) || (d.highlights?.[0]?.content ? stripHtml(d.highlights[0].content) : '')
  }
  if (item?.category === 'opensource') {
    return stripHtml(d.description)
  }
  return stripHtml(d.content)
}
