import request from './request'

const root = '/applicant/settings/ai'

export function getAiSettings() {
  return request.get(`${root}/providers`, { errorMode: 'inline' })
}

export function createAiProvider(data) {
  return request.post(`${root}/providers`, data)
}

export function updateAiProvider(id, data) {
  return request.put(`${root}/providers/${id}`, data)
}

export function deleteAiProvider(id) {
  return request.delete(`${root}/providers/${id}`)
}

export function updateAiProviderApiKey(id, apiKey) {
  return request.put(`${root}/providers/${id}/api-key`, { apiKey })
}

export function clearAiProviderApiKey(id) {
  return request.delete(`${root}/providers/${id}/api-key`)
}

export function createAiModel(providerId, data) {
  return request.post(`${root}/providers/${providerId}/models`, data)
}

export function updateAiModel(id, data) {
  return request.put(`${root}/models/${id}`, data)
}

export function deleteAiModel(id) {
  return request.delete(`${root}/models/${id}`)
}

export function toggleAiModelEnabled(id, enabled) {
  return request.put(`${root}/models/${id}/enabled`, { enabled })
}

export function setDefaultAiModel(id) {
  return request.put(`${root}/models/${id}/default`)
}

export function testAiModel(id) {
  return request.post(`${root}/models/${id}/test`, null, {
    timeout: 30000,
    errorMode: 'inline',
  })
}

export function getAiUsage(params) {
  return request.get(`${root}/usage`, { params, errorMode: 'inline' })
}
