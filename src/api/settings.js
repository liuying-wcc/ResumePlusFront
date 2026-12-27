import request from './request'

export function getSettingsTemplates() {
  return request.get('/applicant/settings/templates')
}

/** 模板详情 */
export function getSettingsTemplate(id) {
  return request.get(`/applicant/settings/templates/${id}`)
}

/** 新增模板 */
export function createSettingsTemplate(data) {
  return request.post('/applicant/settings/templates', data)
}

/** 更新模板 */
export function updateSettingsTemplate(id, data) {
  return request.put(`/applicant/settings/templates/${id}`, data)
}

/** 删除模板 */
export function deleteSettingsTemplate(id) {
  return request.delete(`/applicant/settings/templates/${id}`)
}

const tokens = '/applicant/settings/cli-tokens'
export const listTokens = () => request.get(tokens)
export const createToken = () => request.post(tokens)
export const revokeToken = id => request.delete(tokens + '/' + id)
