import request from './request'

/**
 * 获取基础简历素材总数与各分类计数（供首页概览与素材导航使用）
 * @returns {Promise<{total: number, counts: Record<string, number>}>}
 */
export function getProfileItemSummary() {
  return request.get('/applicant/profile-items/summary')
}

/**
 * 获取本人基础简历素材列表（可选按分类筛选）
 * @param {string} [category]
 * @returns {Promise<{items: Array<object>}>}
 */
export function listProfileItems(category) {
  return request.get('/applicant/profile-items', {
    params: category ? { category } : undefined,
  })
}

/**
 * 保存基础简历素材：携带 id 更新，否则新增（info 分类服务端幂等 Upsert）
 * @param {{id?: number|null, category: string, data: object}} payload
 * @param {object} [options]
 */
export function saveProfileItem(payload, options) {
  const body = { category: payload.category, data: payload.data }
  if (payload.id) {
    return request.put(`/applicant/profile-items/${payload.id}`, body, options)
  }
  return request.post('/applicant/profile-items', body, options)
}

/**
 * 删除单条基础简历素材（不影响已有正式简历）
 * @param {number} id
 */
export function deleteProfileItem(id) {
  return request.delete(`/applicant/profile-items/${id}`)
}

/**
 * 同分类原子重排基础简历素材顺序
 * @param {string} category
 * @param {Array<number>} ids
 */
export function reorderProfileItems(category, ids) {
  return request.put('/applicant/profile-items/reorder', { category, ids })
}
