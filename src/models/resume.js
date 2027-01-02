import { stripHtml } from '@/constants/profileCategories'

/**
 * Route B 正式简历与基础简历统一业务模型：
 * 两端同类内容共用同一套模块枚举、字段名与工厂结构，选材直接按项/按子项复制，零格式转换器。
 */

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** 将纯文本（1–2 行轻量条目，如荣誉与证书）包装为符合后端与 A4 渲染契约的最小 HTML */
export function wrapPlainAsHtml(text) {
  const raw = String(text || '')
  if (!raw.trim()) return ''
  return `<p>${escapeHtml(raw.trim()).replace(/\r?\n+/g, '<br>')}</p>`
}

/** 展示技能正文时去除与分组名称重复的前导「名称：」，避免标题与正文重复出现 */
export function stripDuplicateSkillPrefix(name, content) {
  const html = String(content || '')
  const label = String(name || '').trim()
  if (!label || !html) return html
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const plain = stripHtml(html)
  if (!new RegExp(`^${escaped}\\s*[:：]?`, 'i').test(plain)) return html
  const strongPat = new RegExp(
    `^(\\s*<p(?:\\s[^>]*)?>\\s*)?(?:<(?:strong|b)>\\s*${escaped}\\s*[:：]?\\s*<\\/(?:strong|b)>|${escaped}\\s*[:：])\\s*`,
    'i',
  )
  return html.replace(strongPat, (_m, openP) => openP || '')
}

/**
 * 将「专业技能」写入正式简历 SKILL 模块正文：
 * 基础简历与向导里分组名（name）与技能正文（content）分离存储与展示；
 * 写入正式简历时若存在分组名且正文未自带该前缀，自动前置 <strong>分组名：</strong>。
 */
export function formatSkillEntryHtml(name, content) {
  const html = String(content || '').trim()
  const label = String(name || '').trim()
  if (!html) return ''
  if (!label) return html
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const plain = stripHtml(html)
  if (new RegExp(`^${escaped}\\s*[:：]`, 'i').test(plain)) return html
  const prefix = `<strong>${escapeHtml(label)}：</strong>`
  if (/^<p(?:\s[^>]*)?>/i.test(html)) {
    return html.replace(/^<p(?:\s[^>]*)?>/i, (tag) => `${tag}${prefix}`)
  }
  if (/^<(?:ul|ol|div|blockquote)\b/i.test(html)) {
    return `<p>${prefix}</p>${html}`
  }
  return `<p>${prefix}${html}</p>`
}

export const MODULE_TYPE = Object.freeze({
  BASIC: 1,
  SUMMARY: 9,
  EDUCATION: 3,
  WORK: 2,
  INTERN: 10,
  PROJECT: 4,
  OPENSOURCE: 11,
  SKILL: 5,
  HONORS: 8,
  CUSTOM: 6,
})

export const VALID_MODULE_TYPES = Object.freeze(Object.values(MODULE_TYPE))

/** 九大标准内容模块 + 自定义模块的默认排序 */
export const STANDARD_MODULE_ORDER = Object.freeze([
  MODULE_TYPE.SUMMARY,
  MODULE_TYPE.EDUCATION,
  MODULE_TYPE.WORK,
  MODULE_TYPE.INTERN,
  MODULE_TYPE.PROJECT,
  MODULE_TYPE.OPENSOURCE,
  MODULE_TYPE.SKILL,
  MODULE_TYPE.HONORS,
  MODULE_TYPE.CUSTOM,
])

export const MODULE_META = Object.freeze({
  [MODULE_TYPE.BASIC]: { tab: 'basic', category: 'info', title: '基本信息', english: '' },
  [MODULE_TYPE.SUMMARY]: { tab: 'summary', category: 'summary', title: '个人总结', english: 'SUMMARY' },
  [MODULE_TYPE.EDUCATION]: { tab: 'edu', category: 'education', title: '教育经历', english: 'EDUCATION' },
  [MODULE_TYPE.WORK]: { tab: 'work', category: 'work', title: '工作经历', english: 'EXPERIENCE' },
  [MODULE_TYPE.INTERN]: { tab: 'intern', category: 'intern', title: '实习经历', english: 'INTERNSHIP' },
  [MODULE_TYPE.PROJECT]: { tab: 'project', category: 'project', title: '项目经历', english: 'PROJECTS' },
  [MODULE_TYPE.OPENSOURCE]: { tab: 'opensource', category: 'opensource', title: '开源贡献', english: 'OPEN SOURCE' },
  [MODULE_TYPE.SKILL]: { tab: 'skill', category: 'skills', title: '专业技能', english: 'SKILLS' },
  [MODULE_TYPE.HONORS]: { tab: 'honors', category: 'honors', title: '荣誉与证书', english: 'HONORS & AWARDS' },
  [MODULE_TYPE.CUSTOM]: { tab: 'custom', category: null, title: '自定义模块', english: '' },
})

/** 基础简历分类 -> 正式简历目标模块（一一对应，零映射偏差） */
export const PROFILE_CATEGORY_TO_MODULE_TYPE = Object.freeze({
  summary: MODULE_TYPE.SUMMARY,
  education: MODULE_TYPE.EDUCATION,
  work: MODULE_TYPE.WORK,
  intern: MODULE_TYPE.INTERN,
  project: MODULE_TYPE.PROJECT,
  opensource: MODULE_TYPE.OPENSOURCE,
  skills: MODULE_TYPE.SKILL,
  honors: MODULE_TYPE.HONORS,
})

/** 富文本条目型模块（{ items: [{ content }] }） */
export const RICH_LIST_MODULE_TYPES = Object.freeze([
  MODULE_TYPE.SUMMARY,
  MODULE_TYPE.SKILL,
  MODULE_TYPE.HONORS,
])

// ==================== 共用条目工厂（基础简历与正式简历同一套字段） ====================

let uidSeed = 1
export function nextBulletId(prefix = 'b') {
  return `${prefix}-${Date.now()}-${uidSeed++}`
}

export function createRichItem(content = '') {
  return { content }
}

export function createEducationItem() {
  return {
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
  }
}

export function createWorkItem() {
  return {
    company: '',
    role: '',
    department: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    techStack: [],
    bullets: [{ id: nextBulletId('b'), content: '' }],
  }
}

export function createProjectItem() {
  return {
    name: '',
    role: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    link: '',
    techStack: [],
    description: '',
    highlights: [{ id: nextBulletId('h'), content: '' }],
  }
}

export function createOpensourceItem() {
  return {
    projectName: '',
    date: '',
    projectUrl: '',
    contributionUrl: '',
    description: '',
  }
}

function buildSelectedProfileItem(category, rawData, subSelection) {
  const targetType = PROFILE_CATEGORY_TO_MODULE_TYPE[category]
  if (RICH_LIST_MODULE_TYPES.includes(targetType)) {
    if (category === 'skills') {
      return { content: formatSkillEntryHtml(rawData.name, rawData.content || '') }
    }
    return { content: rawData.content || '' }
  }

  if (category === 'work' || category === 'intern') {
    const allTech = Array.isArray(rawData.techStack) ? rawData.techStack : []
    const allBullets = Array.isArray(rawData.bullets) ? rawData.bullets : []
    const selectedTech = Array.isArray(subSelection?.techStack)
      ? allTech.filter((tag) => subSelection.techStack.includes(tag))
      : [...allTech]
    const selectedBullets = Array.isArray(subSelection?.bulletKeys)
      ? allBullets.filter((b, idx) =>
          subSelection.bulletKeys.includes(b?.id || `bullet-${idx}`),
        )
      : allBullets

    return {
      ...rawData,
      techStack: selectedTech,
      bullets: selectedBullets.map((b) => ({
        id: nextBulletId('b'),
        content: typeof b === 'string' ? b : b?.content || '',
      })),
    }
  }

  if (category === 'project') {
    const allTech = Array.isArray(rawData.techStack) ? rawData.techStack : []
    const allHighlights = Array.isArray(rawData.highlights) ? rawData.highlights : []
    const selectedTech = Array.isArray(subSelection?.techStack)
      ? allTech.filter((tag) => subSelection.techStack.includes(tag))
      : [...allTech]
    const selectedHighlights = Array.isArray(subSelection?.bulletKeys)
      ? allHighlights.filter((h, idx) =>
          subSelection.bulletKeys.includes(h?.id || `highlight-${idx}`),
        )
      : allHighlights

    return {
      ...rawData,
      techStack: selectedTech,
      description: subSelection?.includeDescription === false ? '' : rawData.description || '',
      highlights: selectedHighlights.map((h) => ({
        id: nextBulletId('h'),
        content: typeof h === 'string' ? h : h?.content || '',
      })),
    }
  }

  return rawData
}

/**
 * 将已勾选的基础简历素材批次单向复制到正式简历 content 副本（同类同结构，零转换器）：
 * - 按 selections 顺序写入，不改变用户勾选顺序；
 * - 支持工作/实习/项目经历按子项（技术栈、描述、单条职责/亮点）精确裁剪复制；
 * - 「专业技能」若填写了分组名称且正文未重复前缀，写入正式稿时自动拼接加粗分组名；
 * - 复制后的 bullets / highlights 均生成全新唯一 id，杜绝列表键冲突。
 */
export function applyProfileSelectionsToContent(contentRows, selections) {
  const cloned = JSON.parse(JSON.stringify(contentRows || []))
  const replacedRowIds = new Set()

  for (const entry of selections || []) {
    const category = entry.item?.category
    const targetType = PROFILE_CATEGORY_TO_MODULE_TYPE[category]
    const targetRow = cloned.find((row) => row.moduleType === targetType)
    if (!targetRow) continue

    const shouldReplace = entry.action === 'replace' && !replacedRowIds.has(targetRow.id)
    if (shouldReplace) replacedRowIds.add(targetRow.id)

    const rawData = JSON.parse(JSON.stringify(entry.item?.data || {}))
    const nextItem = buildSelectedProfileItem(category, rawData, entry.subSelection)

    const prevItems = Array.isArray(targetRow.moduleData?.items) ? targetRow.moduleData.items : []
    targetRow.moduleData = {
      ...targetRow.moduleData,
      items: shouldReplace ? [nextItem] : [...prevItems, nextItem],
    }
  }

  return cloned
}
