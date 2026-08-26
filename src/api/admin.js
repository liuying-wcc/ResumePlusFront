import request from './request'

/** 仪表盘统计 */
export function getDashboard() {
  return request.get('/admin/dashboard')
}

/** 用户列表 */
export function getUsers(params) {
  return request.get('/admin/users', { params })
}

/** 冻结/解冻用户 */
export function updateUserStatus(id, data) {
  return request.put(`/admin/users/${id}/status`, data)
}

/** 企业审核列表 */
export function getAdminCompanies(params) {
  return request.get('/admin/companies', { params })
}

/** 企业审核（通过/驳回） */
export function reviewCompany(id, data) {
  return request.put(`/admin/companies/${id}/auth`, data)
}

/** 全站职位列表 */
export function getAdminJobs(params) {
  return request.get('/admin/jobs', { params })
}

/** 强制下架/恢复职位 */
export function updateAdminJobStatus(id, data) {
  return request.put(`/admin/jobs/${id}/status`, data)
}

/** 模板列表（管理员） */
export function getAdminTemplates() {
  return request.get('/admin/templates')
}

/** 模板详情 */
export function getAdminTemplate(id) {
  return request.get(`/admin/templates/${id}`)
}

/** 新增模板 */
export function createAdminTemplate(data) {
  return request.post('/admin/templates', data)
}

/** 更新模板 */
export function updateAdminTemplate(id, data) {
  return request.put(`/admin/templates/${id}`, data)
}

/** 删除模板 */
export function deleteAdminTemplate(id) {
  return request.delete(`/admin/templates/${id}`)
}

/** 管理员列表（仅超级） */
export function getAdmins() {
  return request.get('/admin/admins')
}

/** 创建子管理员 */
export function createAdmin(data) {
  return request.post('/admin/admins', data)
}

/** 更新子管理员（职能/显示名/重置密码） */
export function updateAdmin(id, data) {
  return request.put(`/admin/admins/${id}`, data)
}

/** 删除子管理员 */
export function deleteAdmin(id) {
  return request.delete(`/admin/admins/${id}`)
}
