import request from './request'

/**
 * 按需获取单个后端公共枚举列表（经 Redis 独立键 resumeplus:cache:enum:{type} 缓存）：
 * job-status / profile-categories / module-types / degrees / study-types
 */
export function getEnumByType(type) {
  return request.get(`/common/enums/${encodeURIComponent(type)}`)
}
