import request from './request'

/** 全部字典（按 type 分组），前端渲染下拉选项 */
export function getDicts() {
  return request.get('/common/dicts')
}

/** 字典列表（管理后台，含停用） */
export function getAdminDicts() {
  return request.get('/admin/dicts')
}

/** 新增字典项 */
export function createDict(data) {
  return request.post('/admin/dicts', data)
}

/** 更新字典项 */
export function updateDict(id, data) {
  return request.put(`/admin/dicts/${id}`, data)
}

/** 删除字典项 */
export function deleteDict(id) {
  return request.delete(`/admin/dicts/${id}`)
}
