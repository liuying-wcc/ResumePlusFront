const tabs = { 1: 'basic', 2: 'work', 3: 'edu', 4: 'project', 5: 'skill', 8: 'honors' }
export const moduleTab = (row) => (row.moduleType === 6 ? `custom:${row.id}` : tabs[row.moduleType])
export const moduleTitle = (row) =>
  row.moduleType === 6
    ? row.moduleData?.title?.trim() || '未命名模块'
    : { 1: '基本信息', 2: '工作经历', 3: '教育经历', 4: '项目经历', 5: '专业技能', 8: '荣誉奖项' }[
        row.moduleType
      ]
export function readContent(document = {}, templateOrder = [2, 4, 3, 5, 6, 8]) {
  if (Array.isArray(document.content))
    return document.content
      .filter((x) => x && x.isDeleted !== 1)
      .map((x) => ({ ...x, moduleType: Number(x.moduleType) }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const basic = document['1'] || {}
  const order = [
    ...new Set([...(basic.presentation?.sectionOrder || templateOrder), 2, 3, 4, 5, 6, 8]),
  ]
  const content = [{ id: 'legacy-basic', moduleType: 1, moduleData: basic, sortOrder: 0 }]
  order.forEach((type) => {
    if (type === 1) return
    if (type === 6)
      (document['6']?.items || []).forEach((data, i) =>
        content.push({
          id: `legacy-custom-${i}`,
          moduleType: 6,
          moduleData: data,
          sortOrder: content.length * 10,
        }),
      )
    else if (document[type])
      content.push({
        id: `legacy-${type}`,
        moduleType: type,
        moduleData: document[type],
        sortOrder: content.length * 10,
      })
  })
  return content
}
export function contentProps(rows) {
  const content = [...rows].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const byType = (type) => content.find((x) => x.moduleType === type)?.moduleData || {}
  return {
    content,
    basic: byType(1),
    work: byType(2).items || [],
    edu: byType(3).items || [],
    project: byType(4).items || [],
    skill: byType(5).items || [],
    honors:
      byType(8).content ?? (byType(1).contentSchemaVersion === 2 ? '' : byType(3).honors) ?? '',
    custom: content.filter((x) => x.moduleType === 6).map((x) => ({ ...x.moduleData, id: x.id })),
  }
}

// 建议卡按正文顺序排列，不能写入自动保存及 A4 分页的数据源。
export function reviewGroups(content, suggestions) {
  const ids = new Set(content.map((row) => String(row.id)))
  const byTarget = new Map(suggestions.filter((s) => s.contentId).map((s) => [s.contentId, s]))
  const rows = content.map((original) => {
    return { original, card: byTarget.get(String(original.id)), title: moduleTitle(original) }
  })
  const offset = Number(rows[0]?.original.moduleType === 1)
  for (const card of suggestions) {
    if (ids.has(card.contentId)) continue
    const stale = !!card.contentId || !!card.order?.some((id) => !ids.has(id))
    const item = {
      card,
      stale,
      title: card.operation === 'REORDER' ? '模块顺序' : moduleTitle(card),
    }
    if (card.operation === 'ADD') rows.splice(card.position + offset, 0, item)
    else rows.push(item)
  }
  return rows
}
