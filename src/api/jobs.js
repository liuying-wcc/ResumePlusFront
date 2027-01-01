import request from './request'

const base = '/applicant/jobs'
const headers = (key) => ({ 'Idempotency-Key': key })

export function label(j) {
  return j ? [j.company, j.title, j.department].filter(Boolean).join(' · ') : '未关联'
}

export function bindResume(id, jobId, previousJobId) {
  return request.put(`/applicant/resumes/${id}/job`, { jobId, previousJobId })
}

export function listJobs(params) {
  return request.get(base, { params })
}

export function getJobDetail(id) {
  return request.get(`${base}/${id}`)
}

export function getJobChoices() {
  return request.get(`${base}/choices`)
}

export function previewJobImport(body) {
  return request.post(`${base}/import-preview`, body)
}

export function saveJob(id, body, key) {
  return id
    ? request.put(`${base}/${id}`, body)
    : request.post(base, body, { headers: headers(key) })
}

export function archiveJob(id, archived) {
  return request.put(`${base}/${id}/archive`, null, { params: { archived } })
}

export function updateJobStatus(id, status) {
  return request.put(`${base}/${id}/status`, { status })
}

export function prepareJobResume(jobId, source, body, key) {
  return request.post(
    '/applicant/resumes' + (source ? `/${source}/duplicate` : ''),
    source ? null : body,
    { params: { jobId }, headers: headers(key) },
  )
}
