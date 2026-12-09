import request from './request'

// ==================== 求职者 ====================

/** 投递简历 */
export function apply(data) {
  return request.post('/applicant/applications', data)
}

/** 我的投递列表 */
export function getMyApplications(params) {
  return request.get('/applicant/applications', { params })
}

/** 投递详情（含快照 + 面试） */
export function getApplicationDetail(id) {
  return request.get(`/applicant/applications/${id}`)
}

/** 我的面试列表 */
export function getMyInterviews(id) {
  return request.get(`/applicant/applications/${id}/interviews`)
}

// ==================== 招聘者 ====================

/** 招聘者投递详情（含快照和面试） */
export function getRecruiterApplicationDetail(id) {
  return request.get(`/recruiter/applications/${id}`)
}

/** 简历接收箱 */
export function getInbox(params) {
  return request.get('/recruiter/applications/inbox', { params })
}

/** 投递状态流转 */
export function updateApplicationStatus(id, data) {
  return request.put(`/recruiter/applications/${id}/status`, data)
}

/** 人才库收藏 */
export function toggleFavorite(id, data) {
  return request.put(`/recruiter/applications/${id}/favorite`, data)
}

/** 创建面试邀约 */
export function createInterview(id, data) {
  return request.post(`/recruiter/applications/${id}/interviews`, data)
}

/** 更新面试（完成/取消/改时间） */
export function updateInterview(id, interviewId, data) {
  return request.put(`/recruiter/applications/${id}/interviews/${interviewId}`, data)
}
