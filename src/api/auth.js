import request from './request'

/**
 * 获取验证码
 * @returns {Promise<{code: number, data: {captchaKey: string, captchaImage: string}}>}
 */
export function getCaptcha() {
  return request.get('/auth/captcha')
}

/**
 * 登录
 * @param {object} params
 * @param {string} params.username - 用户名
 * @param {string} params.password - 密码
 * @param {string} params.captchaKey - 验证码 key
 * @param {string} params.captchaCode - 验证码
 * @returns {Promise}
 */
export function login(params) {
  return request.post('/auth/login', params)
}

/**
 * 注册
 * @param {object} params
 * @param {string} params.username - 用户名
 * @param {string} params.password - 密码
 * @param {string} params.confirmPassword - 确认密码
 * @param {string} params.captchaKey - 验证码 key
 * @param {string} params.captchaCode - 验证码
 * @param {number} params.userType - 用户类型（1=求职者, 2=招聘者）
 * @returns {Promise}
 */
export function register(params) {
  return request.post('/auth/register', params)
}

/**
 * 修改密码
 * @param {object} params
 * @param {string} params.oldPassword - 旧密码
 * @param {string} params.newPassword - 新密码
 * @param {string} params.confirmPassword - 确认新密码
 * @returns {Promise}
 */
export function changePassword(params) {
  return request.post('/auth/password/change', params)
}
