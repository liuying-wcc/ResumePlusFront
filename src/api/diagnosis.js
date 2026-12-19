import request from './request'

/**
 * 简历评分（当前为后端离线规则，同简历 24h 缓存）
 * TODO：接入真实 AI 诊断时同步报告合同、清理旧规则结果及页面固定评语，见 AIDiagnosisPanel.vue。
 */
export function getDiagnosis(id) {
  return request.post(`/applicant/diagnosis/${id}/score`)
}

/**
 * 文本润色（当前为后端规则模板）
 * TODO：接入真实 AI 润色时删除后端固定前缀/建议，联查 AIDiagnosisPanel.vue 的结果展示。
 */
export function polishText(id, data) {
  return request.post(`/applicant/diagnosis/${id}/polish`, data)
}
