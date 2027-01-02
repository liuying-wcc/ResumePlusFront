import request, { API_BASE_URL, requestBlob } from './request'
import { MODULE_TYPE } from '@/models/resume'

/**
 * 简历列表（分页）
 * @param {object} params - { page, size, jobId, ignoreTop }
 */
export function getResumes(params) {
  return request.get('/applicant/resumes', { params })
}

/**
 * 新建简历并初始化路线 B 九大标准模块
 */
export function createResume(data, requestId) {
  return request.post('/applicant/resumes', data, { headers: { 'Idempotency-Key': requestId } })
}

/**
 * 简历详情（含内容模块与双层乐观锁版本）
 */
export function getResumeDetail(id) {
  return request.get(`/applicant/resumes/${id}`)
}

/**
 * 更新简历元信息（携带 resume.version 乐观锁基线）
 */
export function updateResume(id, data) {
  return request.put(`/applicant/resumes/${id}`, data, { errorMode: 'inline' })
}

/**
 * 删除简历（软删除）
 */
export function deleteResume(id) {
  return request.delete(`/applicant/resumes/${id}`)
}

/**
 * 复制简历
 */
export function duplicateResume(id, requestId) {
  return request.post(`/applicant/resumes/${id}/duplicate`, null, {
    headers: { 'Idempotency-Key': requestId },
  })
}

/**
 * 置顶/取消置顶简历
 */
export function setTopResume(id, isTop) {
  return request.put(`/applicant/resumes/${id}/top`, { isTop })
}

/**
 * 更新简历内容模块（自动保存，携带 resume_content.version 乐观锁基线）
 */
export function updateContent(id, contentId, data, version) {
  return request.put(
    `/applicant/resumes/${id}/content/${contentId}`,
    { moduleData: data, version },
    { errorMode: 'inline' },
  )
}

/**
 * 新增自定义模块（携带 resume.version 乐观锁基线）
 */
export function createContent(id, title, moduleType = MODULE_TYPE.CUSTOM, version) {
  return request.post(
    `/applicant/resumes/${id}/content`,
    {
      moduleType,
      moduleData: moduleType === MODULE_TYPE.CUSTOM ? { title, content: '' } : {},
      version,
    },
    { errorMode: 'inline' },
  )
}

/**
 * 删除自定义模块（携带 resume.version 乐观锁基线）
 */
export function deleteContent(id, contentId, version) {
  return request.delete(`/applicant/resumes/${id}/content/${contentId}`, {
    params: version != null ? { version } : undefined,
    errorMode: 'inline',
  })
}

/**
 * 调整正文模块顺序（携带 resume.version 乐观锁基线，匹配 ContentOrderDTO）
 */
export function reorderContent(id, ids, version) {
  return request.put(
    `/applicant/resumes/${id}/content/order`,
    { ids, version },
    { errorMode: 'inline' },
  )
}

/**
 * 上传简历照片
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
 */
export function exportResume(id) {
  return requestBlob({
    url: `/applicant/resumes/${id}/export`,
    method: 'post',
    timeout: 60000,
  })
}
