import {
  MODULE_META,
  MODULE_TYPE,
  RICH_LIST_MODULE_TYPES,
  VALID_MODULE_TYPES,
} from '@/models/resume'

export const moduleTab = (row) =>
  row.moduleType === MODULE_TYPE.CUSTOM
    ? `custom:${row.id}`
    : MODULE_META[row.moduleType]?.tab

export const moduleTitle = (row) =>
  row.moduleType === MODULE_TYPE.CUSTOM
    ? row.moduleData?.title?.trim() || '未命名模块'
    : MODULE_META[row.moduleType]?.title

const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const unsupported = () => {
  throw new Error('不支持的简历正文格式，请核对数据；未执行转换或保存')
}

// Route B 统一正文校验：BASIC 存基本信息，CUSTOM 存 { title, content }，其余八大标准模块统一存 { items: [...] }。
export function validateContent(rows) {
  if (!Array.isArray(rows)) unsupported()
  return rows
    .filter((row) => row?.isDeleted !== 1)
    .map((row) => {
      const type = Number(row?.moduleType)
      const data = row?.moduleData
      if (!record(row) || !VALID_MODULE_TYPES.includes(type) || !record(data)) unsupported()
      if (type === MODULE_TYPE.BASIC) {
        if (
          data.presentation != null &&
          (!record(data.presentation) || 'sectionOrder' in data.presentation)
        )
          unsupported()
      } else if (type === MODULE_TYPE.CUSTOM) {
        if (
          'items' in data ||
          ('content' in data && typeof data.content !== 'string') ||
          ('title' in data && typeof data.title !== 'string')
        )
          unsupported()
      } else {
        if ('content' in data || !Array.isArray(data.items) || data.items.some((item) => !record(item))) {
          unsupported()
        }
        if (
          RICH_LIST_MODULE_TYPES.includes(type) &&
          data.items.some(
            (item) => typeof item.content !== 'string' || 'category' in item || 'skills' in item,
          )
        )
          unsupported()
      }
      return { ...row, moduleType: type }
    })
}

export function readContent(document = {}) {
  if (!record(document) || !Array.isArray(document.content)) unsupported()
  return validateContent(document.content).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
}

export function contentProps(rows) {
  const content = validateContent(rows).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const byType = (type) => content.find((x) => x.moduleType === type)?.moduleData || {}
  return {
    content,
    basic: byType(MODULE_TYPE.BASIC),
    summary: byType(MODULE_TYPE.SUMMARY).items || [],
    edu: byType(MODULE_TYPE.EDUCATION).items || [],
    work: byType(MODULE_TYPE.WORK).items || [],
    intern: byType(MODULE_TYPE.INTERN).items || [],
    project: byType(MODULE_TYPE.PROJECT).items || [],
    opensource: byType(MODULE_TYPE.OPENSOURCE).items || [],
    skill: byType(MODULE_TYPE.SKILL).items || [],
    honors: byType(MODULE_TYPE.HONORS).items || [],
    custom: content
      .filter((x) => x.moduleType === MODULE_TYPE.CUSTOM)
      .map((x) => ({ ...x.moduleData, id: x.id })),
  }
}

// 建议卡按正文顺序排列，不能写入自动保存及 A4 分页的数据源。
export function reviewGroups(content, suggestions) {
  const ids = new Set(content.map((row) => String(row.id)))
  const byTarget = new Map(
    suggestions.filter((s) => s.contentId).map((s) => [String(s.contentId), s]),
  )
  const rows = content.map((original) => {
    const card = byTarget.get(String(original.id))
    return {
      original,
      card,
      stale: Boolean(card?.stale),
      title: moduleTitle(original),
    }
  })
  const offset = Number(rows[0]?.original.moduleType === MODULE_TYPE.BASIC)
  for (const card of suggestions) {
    if (card.contentId && ids.has(String(card.contentId))) continue
    const stale = Boolean(
      card.stale || !!card.contentId || !!card.order?.some((id) => !ids.has(String(id))),
    )
    const item = {
      card,
      stale,
      title: card.operation === 'REORDER' ? '模块顺序' : moduleTitle(card),
    }
    if (card.operation === 'ADD') rows.splice((card.position ?? 0) + offset, 0, item)
    else rows.push(item)
  }
  return rows
}
