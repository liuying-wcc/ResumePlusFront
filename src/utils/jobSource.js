/** 常用招聘来源平台选项 */
export const JOB_SOURCE_PLATFORMS = [
  '公司官网',
  'BOSS直聘',
  '拉勾招聘',
  '猎聘',
  '牛客网',
  '脉脉',
  '实习僧',
  'LinkedIn',
  '内推',
]

const DOMAIN_PLATFORM_RULES = [
  [/zhipin\.com/i, 'BOSS直聘'],
  [/lagou\.com/i, '拉勾招聘'],
  [/liepin\.com/i, '猎聘'],
  [/nowcoder\.com/i, '牛客网'],
  [/maimai\.cn/i, '脉脉'],
  [/shixiseng\.com/i, '实习僧'],
  [/linkedin\.com/i, 'LinkedIn'],
]

/**
 * 本地根据链接域名识别来源平台（不联网、不调用 AI）。
 * 无法识别时返回空字符串。
 */
export function detectPlatformFromUrl(url) {
  if (!url) return ''
  try {
    const host = new URL(url.trim()).hostname
    for (const [pattern, name] of DOMAIN_PLATFORM_RULES) {
      if (pattern.test(host)) return name
    }
    return ''
  } catch {
    return ''
  }
}
