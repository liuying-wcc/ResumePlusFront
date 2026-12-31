import request, { API_BASE_URL, requestBlob } from './request'
import { MODULE_TYPE } from '@/models/resume'

/**
 * 简历列表（分页）
 * @param {object} params - { page, size, jobId, ignoreTop }
 * @returns {Promise<{records: Array, total: number, page: number, pageSize: number}>}
 */
export function getResumes(params) {
  return request.get('/applicant/resumes', { params })
}

/**
 * 新建简历并初始化路线 B 九大标准模块
 * @param {object} data - { title, templateId, jobId }
 * @returns {Promise<number>} 新简历 ID
 */
export function createResume(data, requestId) {
  return request.post('/applicant/resumes', data, { headers: { 'Idempotency-Key': requestId } })
}

/**
 * 简历详情（含内容模块）
 * @returns {Promise<object>}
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
 * @returns {Promise<number>} 新简历 ID
 */
export function duplicateResume(id, requestId) {
  return request.post(`/applicant/resumes/${id}/duplicate`, null, { headers: { 'Idempotency-Key': requestId } })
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
export function createContent(id, title, moduleType = MODULE_TYPE.CUSTOM) {
  return request.post(`/applicant/resumes/${id}/content`, {
    moduleType,
    moduleData: moduleType === MODULE_TYPE.CUSTOM ? { title, content: '' } : {},
  })
}
export function deleteContent(id, contentId) {
  return request.delete(`/applicant/resumes/${id}/content/${contentId}`)
}
export function reorderContent(id, ids) {
  return request.put(`/applicant/resumes/${id}/content/order`, ids)
}

/**
 * 上传简历照片
 * @param {number|string} id
 * @param {FormData} form
 */
export function uploadResumePhoto(id, form) {
  return request.post(`/applicant/resumes/${id}/photo`, form)
}

/**
 * 页面卸载兜底保存（fetch keepalive 直发，不阻塞页面关闭）
 */
export function flushResumeOnUnload(path, body) {
  const token = localStorage.getItem('token')
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  fetch(API_BASE_URL + path, {
    method: 'PUT',
    headers,
    keepalive: true,
    body: JSON.stringify(body),
  }).catch(() => {})
}

/**
 * 导出简历为 PDF（返回 Blob，由前端触发下载）
 * @returns {Promise<Blob>}
 */
export function exportResume(id) {
  return requestBlob({
    url: `/applicant/resumes/${id}/export`,
    method: 'post',
    timeout: 60000,
  })
}
