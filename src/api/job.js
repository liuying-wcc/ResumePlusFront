import request from './request'

/**
 * 我的职位列表（分页）
 */
export function getJobs(params) {
  return request.get('/recruiter/jobs', { params })
}

/**
 * 发布职位
 */
export function createJob(data) {
  return request.post('/recruiter/jobs', data)
}

/**
 * 职位详情
 */
export function getJob(id) {
  return request.get(`/recruiter/jobs/${id}`)
}

/**
 * 更新职位
 */
export function updateJob(id, data) {
  return request.put(`/recruiter/jobs/${id}`, data)
}

/**
 * 删除职位
 */
export function deleteJob(id) {
  return request.delete(`/recruiter/jobs/${id}`)
}

/**
 * 职位上下架
 */
export function updateJobStatus(id, data) {
  return request.put(`/recruiter/jobs/${id}/status`, data)
}

// ==================== 公开职位广场 ====================

/**
 * 职位广场（公开，仅招聘中）
 */
export function getPublicJobs(params) {
  return request.get('/common/jobs', { params })
}

/**
 * 职位详情（公开浏览）
 */
export function getPublicJob(id) {
  return request.get(`/common/jobs/${id}`)
}
