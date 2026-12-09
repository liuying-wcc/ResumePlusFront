import request from './request'

/**
 * 生成分享链接（可选密码）
 * @param {number} resumeId
 * @param {object} data - { password?, expireDays? }
 * @returns {Promise<{code:number, data:{shareCode:string, url:string, expireTime:string}}>}
 */
export function createShare(resumeId, data) {
  return request.post(`/applicant/resumes/${resumeId}/share`, data)
}

/**
 * 公开查询分享数据
 * @param {object} data - { code, password? }
 * @returns {Promise<{code:number, data:{title:string, modules:object, templateConfig:object}}>}
 */
export function queryShare(data) {
  return request.post('/share/query', data, { errorMode: 'inline' })
}
