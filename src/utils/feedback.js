import { ElMessage } from 'element-plus'

/** 未实现功能统一使用灰色信息提示；重复点击合并显示。 */
export function showFeatureUnavailable() {
  return ElMessage.info({ message: '功能暂未开发', grouping: true })
}
