const apiBase = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export function resumePhotoUrl(value) {
  if (typeof value !== 'string' || !/^\/uploads\/resume-photos\/[a-f0-9-]+\.png$/.test(value)) return ''
  return `${apiBase}${value}`
}
