import request from './request'

/**
 * 公开模板列表（新建简历选模板用）
 * @returns {Promise<{code:number, data:Array<{id:number, name:string, thumbnail:string, category:string, isPremium:boolean, configJson:object}>}>}
 */
export function getTemplates() {
  return request.get('/common/templates')
}

/**
 * 模板详情（含样式配置，编辑器切换模板用）
 * @returns {Promise<{code:number, data:{id:number, name:string, thumbnail:string, category:string, isPremium:boolean, configJson:object}}>}
 */
export function getTemplateDetail(id) {
  return request.get(`/common/templates/${id}`)
}
