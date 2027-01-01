import { ElMessage } from 'element-plus'

/** 轻量成功提示（短暂展示、合并重复消息）。 */
export function notifySuccess(message) {
  return ElMessage.success({ message, grouping: true })
}

/** 轻量信息提示（短暂展示、合并重复消息）。 */
export function notifyInfo(message) {
  return ElMessage.info({ message, grouping: true })
}

/** 轻量错误提示（合并重复消息；需用户持续处理的错误请配合 FeedbackBanner）。 */
export function notifyError(message) {
  return ElMessage.error({ message, grouping: true })
}
