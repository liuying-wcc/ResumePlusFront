import request from './request'

/**
 * 公开模板列表（新建简历与编辑器选模板用）
 * @returns {Promise<Array<{id: number, name: string, thumbnail: string, category: string, configJson: object}>>}
 */
export function getTemplates() {
  return request.get('/common/templates')
}

/**
 * 模板详情（含样式配置，编辑器切换模板用）
 * @returns {Promise<{id: number, name: string, thumbnail: string, category: string, configJson: object}>}
 */
export function getTemplateDetail(id) {
  return request.get(`/common/templates/${id}`)
}

/** 个人设置：模板列表 */
export function getSettingsTemplates() {
  return request.get('/applicant/settings/templates')
}

/** 个人设置：模板详情 */
export function getSettingsTemplate(id) {
  return request.get(`/applicant/settings/templates/${id}`)
}

/** 个人设置：新增模板，返回新模板 ID */
export function createSettingsTemplate(data) {
  return request.post('/applicant/settings/templates', data)
}

/** 个人设置：更新模板 */
export function updateSettingsTemplate(id, data) {
  return request.put(`/applicant/settings/templates/${id}`, data)
}

/** 个人设置：删除模板（软删除，使用中返回 409） */
export function deleteSettingsTemplate(id) {
  return request.delete(`/applicant/settings/templates/${id}`)
}
