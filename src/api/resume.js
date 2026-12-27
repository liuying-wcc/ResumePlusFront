import request from './request'

/**
 * 简历列表（分页）
 * @param {object} params - { page, size }
 * @returns {Promise<{code:number, data:{records:Array, total:number, page:number, pageSize:number}}>}
 */
export function getResumes(params) {
  return request.get('/applicant/resumes', { params })
}

/**
 * 新建简历并初始化内置模块
 * @param {object} data - { title, templateId, targetJob, industry }
 * @returns {Promise<{code:number, data:number}>} 新简历 ID
 */
export function createResume(data) {
  return request.post('/applicant/resumes', data)
}

/**
 * 简历详情（含内容模块）
 * @returns {Promise<{code:number, data:object}>}
 */
export function getResumeDetail(id) {
  return request.get(`/applicant/resumes/${id}`)
}

/**
 * 更新简历元信息
 * @param {number} id
 * @param {object} data - { title, templateId, targetJob, industry, language }
 */
export function updateResume(id, data) {
  return request.put(`/applicant/resumes/${id}`, data)
}

/**
 * 删除简历（软删除）
 */
export function deleteResume(id) {
  return request.delete(`/applicant/resumes/${id}`)
}

/**
 * 复制简历
 * @returns {Promise<{code:number, data:number}>} 新简历 ID
 */
export function duplicateResume(id) {
  return request.post(`/applicant/resumes/${id}/duplicate`)
}

/**
 * 置顶/取消置顶简历
 * @param {number} id
 * @param {boolean} isTop
 */
export function setTopResume(id, isTop) {
  return request.put(`/applicant/resumes/${id}/top`, { isTop })
}

/**
 * 更新简历内容模块（自动保存）
 * @param {number} id
 * @param {number|string} contentId - 独立模块 ID
 * @param {object} data - 当前模块内容
 */
export function updateContent(id, contentId, data) {
  return request.put(`/applicant/resumes/${id}/content/${contentId}`, { moduleData: data })
}
export function createContent(id, title, moduleType = 6) {
  return request.post(`/applicant/resumes/${id}/content`, { moduleType, moduleData: moduleType === 6 ? { title, content: '' } : {} })
}
export function deleteContent(id, contentId) {
  return request.delete(`/applicant/resumes/${id}/content/${contentId}`)
}
export function reorderContent(id, ids) {
  return request.put(`/applicant/resumes/${id}/content/order`, ids)
}

/**
 * 导出简历为 PDF（返回 Blob，由前端触发下载）
 * @returns {Promise<Blob>}
 */
export async function exportResume(id) {
  const blob = await request.post(`/applicant/resumes/${id}/export`, null, {
    responseType: 'blob',
    timeout: 60000,
  })
  // 业务异常也可能通过 HTTP 200 返回 JSON，不能将错误内容保存成 PDF。
  if (blob.type?.includes('json')) {
    const result = JSON.parse(await blob.text())
    throw new Error(result.message || 'PDF 导出失败，请检查本机打印服务')
  }
  return blob
}
