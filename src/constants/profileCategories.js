import { reactive } from 'vue'

/**
 * 基础简历固定九大素材分类（由后端 GET /common/enums 驱动水合；
 * 仅保留初始加载前的轻量兜底，确保与后端 ProfileCategoryEnum 一致）。
 */
export const PROFILE_CATEGORIES = reactive([
  { key: 'info', label: '个人信息', singleton: true, addText: '', moduleTypeCode: 1 },
  { key: 'summary', label: '个人总结', singleton: false, addText: '新增个人总结', moduleTypeCode: 9 },
  { key: 'education', label: '教育经历', singleton: false, addText: '新增教育经历', moduleTypeCode: 3 },
  { key: 'work', label: '工作经历', singleton: false, addText: '新增工作经历', moduleTypeCode: 2 },
  { key: 'intern', label: '实习经历', singleton: false, addText: '新增实习经历', moduleTypeCode: 10 },
  { key: 'project', label: '项目经历', singleton: false, addText: '新增项目经历', moduleTypeCode: 4 },
  { key: 'skills', label: '专业技能', singleton: false, addText: '新增专业技能', moduleTypeCode: 5 },
  { key: 'honors', label: '荣誉与证书', singleton: false, addText: '新增荣誉与证书', moduleTypeCode: 8 },
  { key: 'opensource', label: '开源贡献', singleton: false, addText: '新增开源贡献', moduleTypeCode: 11 },
])

export const PROFILE_CATEGORY_MAP = reactive(
  Object.fromEntries(PROFILE_CATEGORIES.map((item) => [item.key, item])),
)

export function hydrateProfileCategories(list) {
  if (!Array.isArray(list) || !list.length) return
  PROFILE_CATEGORIES.splice(0, PROFILE_CATEGORIES.length, ...list)
  for (const key of Object.keys(PROFILE_CATEGORY_MAP)) {
    delete PROFILE_CATEGORY_MAP[key]
  }
  for (const item of list) {
    PROFILE_CATEGORY_MAP[item.key] = item
  }
}

export function stripHtml(html) {
  if (!html) return ''
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
