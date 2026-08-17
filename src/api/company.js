import request from './request'

/**
 * 我的企业信息（未创建返回 data=null）
 */
export function getMyCompany() {
  return request.get('/recruiter/company')
}

/**
 * 保存草稿（不改变认证状态）
 */
export function saveCompanyDraft(data) {
  return request.post('/recruiter/company', data)
}

/**
 * 提交认证（状态置认证中）
 */
export function submitCompany(data) {
  return request.post('/recruiter/company/submit', data)
}
