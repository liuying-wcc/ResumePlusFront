import request from './request'

/** 获取当前用户账号资料（仅头像与只读用户名） */
export function getProfile() {
  return request.get('/user/profile')
}

/** 上传头像，返回 { url } */
export function uploadAvatar(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/user/avatar', formData)
}
