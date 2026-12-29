import { ElMessage } from 'element-plus'

/** 未实现功能统一使用灰色信息提示；重复点击合并显示。 */
export function showFeatureUnavailable() {
  return ElMessage.info({ message: '功能暂未开发', grouping: true })
}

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
