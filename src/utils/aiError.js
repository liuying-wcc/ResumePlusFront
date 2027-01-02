// Java JSON 使用 data.aiCode，SSE error 事件使用 code。
const messages = new Map(
  Object.entries({
    BUSY: '当前账号已有 AI 任务在执行，请等待完成后再发送。',
    ID_CONFLICT: '消息标识冲突，请重新发送。',
    CALL_CONFLICT: '回答记录不一致，请刷新会话。',
    CANCELLED: '生成已停止',
    SERVICE_INTERRUPTED: '服务重启中断了本轮任务，已保留生成进度。',
    TOOL_LIMIT: '已达到工具调用上限，请缩小问题范围。',
    INVALID_OUTPUT: '模型返回的结果格式有误，请重新生成。',
    SAVE_FAILED: '无法确认本轮结果是否保存，请刷新会话查看。',
    EXPIRED: '本轮对话已过期，请刷新会话。',
    CONTEXT_LIMIT: '上下文过长，请缩短输入或新建会话。',
    MODEL_RATE_LIMIT: '模型请求过于频繁，请稍后再试。',
    MODEL_AUTH_FAILED: '模型服务认证失败，请检查本机 API Key 或切换模型。',
    MODEL_TIMEOUT: '模型响应超时，请稍后再试。',
    CHAT_TIMEOUT: '本轮对话超时，请缩短问题后重试。',
    AI_TIMEOUT: 'AI 服务响应超时，请稍后再试。',
    MODEL_DISABLED: '模型未启用，请切换模型。',
    AI_UNAVAILABLE: 'AI 服务暂不可用，请稍后再试。',
    SERVICE_UNAVAILABLE: 'AI 服务暂不可用，请稍后再试。',
    NOT_FOUND: '找不到对应的记录，请刷新会话。',
    FORBIDDEN: 'AI 服务访问受限，请检查本机服务配置。',
    INVALID_REFERENCE: '引用已失效，请移除或重新选择。',
    INVALID_ARGUMENT: '请求参数无效，请检查输入。',
    UNPROCESSABLE_ENTITY: '请求参数无效，请检查输入和模型选择。',
    DATABASE_ERROR: '数据服务暂不可用，请稍后再试。',
    INTERNAL_ERROR: 'AI 服务发生错误，请稍后再试。',
    CONFLICT: '对应模块已发生变化，为防止覆盖你的手动修改已拦截本次操作。',
    STREAM_INTERRUPTED: 'AI 服务连接中断，请刷新会话。',
  }),
)

export function aiMessage(error, fallback = '回答未完成，请稍后再试。') {
  if (error?.sessionChanged || error?.authInvalid) return '登录状态已变更，请重新登录。'
  if (error?.code === 409 || error?.status === 409 || error?.response?.status === 409) {
    return error?.message || messages.get('CONFLICT')
  }
  const code = error?.aiCode ?? error?.data?.aiCode ?? error?.code
  if (messages.has(code)) return messages.get(code)
  if (error instanceof TypeError || error.message === 'Network Error')
    return '网络连接中断，请检查网络。'
  if (/^timeout of /i.test(error.message)) return messages.get('AI_TIMEOUT')
  if (
    typeof error.message === 'string' &&
    error.message &&
    !error.message.startsWith('Request failed with status code ')
  )
    return error.message
  if (error.status === 504) return messages.get('AI_TIMEOUT')
  if (error.status >= 500) return messages.get('AI_UNAVAILABLE')
  return fallback
}
