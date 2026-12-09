import request, { authRequest } from './request'

/**
 * 获取验证码
 * @param {string} [oldCaptchaKey] - 刷新时需要作废的旧验证码 key
 * @returns {Promise<{code: number, data: {captchaKey: string, captchaImage: string}}>}
 */
export function getCaptcha(oldCaptchaKey) {
  return request.get('/auth/captcha', {
    params: oldCaptchaKey ? { oldCaptchaKey } : undefined,
  })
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

/**
 * 刷新 Token（用 Refresh Token 换新 token 对，轮换签发）
 * 走 authRequest 裸实例：刷新接口自身的 401 不应再触发拦截器递归刷新
 * @param {object} params
 * @param {string} params.refreshToken - Refresh Token
 * @returns {Promise<{code: number, data: {token: string, refreshToken: string}}>}
 */
export function refreshToken(params) {
  return authRequest.post('/auth/refresh', params).then((res) => res.data)
}

/**
 * 登出（服务端注销：拉黑当前 Access Token + 删除当前设备 Refresh Token 会话）
 * 走 authRequest 裸实例：登出接口的失败不弹「登录状态失效」
 * @param {object} params
 * @param {string} params.refreshToken - Refresh Token
 * @returns {Promise}
 */
export function logout(params) {
  return authRequest.post('/auth/logout', params).then((res) => res.data)
}
