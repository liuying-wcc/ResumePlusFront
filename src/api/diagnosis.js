import request from './request'

/**
 * 简历 AI 评分（同简历 24h 缓存）
 */
export function getDiagnosis(id) {
  return request.post(`/applicant/diagnosis/${id}/score`)
}

/**
 * AI 润色
 */
export function polishText(id, data) {
  return request.post(`/applicant/diagnosis/${id}/polish`, data)
}
