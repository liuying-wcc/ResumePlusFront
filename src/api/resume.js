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
 * 新建简历（自动初始化 5 个空模块）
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
 * 置顶/取消置顶简历（置顶需 VIP 权益）
 * @param {number} id
 * @param {boolean} isTop
 */
export function setTopResume(id, isTop) {
  return request.put(`/applicant/resumes/${id}/top`, { isTop })
}

/**
 * 更新简历内容模块（自动保存）
 * @param {number} id
 * @param {object} data - { moduleType: number, moduleData: object }
 */
export function updateContent(id, data) {
  return request.put(`/applicant/resumes/${id}/content`, data)
}

/**
 * 导出简历为 PDF（返回 Blob，由前端触发下载）
 * @returns {Promise<Blob>}
 */
export function exportResume(id) {
  return request.post(`/applicant/resumes/${id}/export`, null, { responseType: 'blob' })
}
