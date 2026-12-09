import { API_BASE_URL } from '@/api/config'
export function resumePhotoUrl(value) {
  if (typeof value !== 'string' || !/^\/uploads\/resume-photos\/[a-f0-9-]+\.png$/.test(value)) return ''
  return `${API_BASE_URL.replace(/\/$/, '')}${value}`
}
