import request from './request'

/** 获取当前用户个人资料 */
export function getProfile() {
  return request.get('/user/profile')
}

/** 更新个人资料（性别/出生日期/手机号） */
export function updateProfile(data) {
  return request.put('/user/profile', data)
}

/** 上传头像，返回 { url } */
export function uploadAvatar(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/user/avatar', formData)
}
