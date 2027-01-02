/**
 * ResumePlus 全站软件名词管理
 * 集中维护跨页面、跨组件反复出现的模块名、标签名、操作术语与 AI 快捷任务配置，
 * 修改一处即可全站同步，避免各页面文案漂移。
 */

export const APP_TERMS = Object.freeze({
  brand: 'ResumePlus',
  home: '首页',
  profileItems: '基础简历',
  jobs: '岗位库',
  resumes: '简历库',
  settings: '个人设置',
})

export const EDITOR_TERMS = Object.freeze({
  tabEditor: '简历编辑',
  tabMaterial: '素材选取',
  tabAssistant: 'AI 助手',
  tabJob: '岗位说明',
  livePreview: '实时预览',
  formalDraft: '当前正式稿',
  diffPreview: '写入后预览',
  unwrittenBadge: '未写入',
  layoutSettings: '排版设置',
  fullscreenPreview: '全屏预览',
  exportPdf: '导出 PDF',
})

export const AI_TERMS = Object.freeze({
  assistantName: 'AI 助手',
  newSession: '新会话',
  historySessions: '历史会话',
  welcomeTitle: '想怎么完善这份简历？',
  inputPlaceholderNew: '说说你的要求，或选择上方快捷操作…',
  inputPlaceholderChat: '继续提问，或让 AI 调整建议…',
  inputPlaceholderBusy: '可以先写下一个问题…',
  allowReadProfile: '允许 AI 读取基础简历',
  importJd: '引入 JD',
  jdPrefix: 'JD',
  jdExcludeNotesTip: '发送时自动带入关联岗位说明（不包含个人备注）',
  send: '发送',
  stop: '停止',
  stopping: '停止中',
  connecting: '正在连接 AI 助手…',
  reconnect: '重新连接',
  refresh: '刷新',
  quickMenuLabel: '快捷操作',
  keyHint: 'Enter 发送 · Shift + Enter 换行',
  suggestionReplaceWarning: '新生成的修改建议将覆盖同模块旧建议，其余模块建议继续保留',
  disclaimer: 'AI 生成内容仅供参考',
  emptyHistoryTitle: '暂无历史会话',
  emptyHistoryDesc: '发送第一条消息后，会话会自动保存在这里。',
  historyFailedTitle: '历史会话加载失败',
  connectionFailedTitle: 'AI 助手暂时无法连接',
  connectionFailedDesc: '请检查服务状态或稍后重试，简历编辑与预览仍可正常使用。',
  aiGeneratingBadge: 'AI 生成中 · 暂只读',
  formalMode: '正式稿',
  suggestionMode: '建议对照',
  suggestionCardTitle: '修改建议',
  suggestionStaleBadge: '原模块已修改 · 已过期',
  unlinkedJobHint: '关联目标岗位后，AI 可结合职位说明给出更精准的诊断与润色建议',
  bindJobAction: '关联岗位',
  recommendRequireJobTip: '请先选择上方目标岗位，再使用 AI 推荐',
  recommendTitle: '智能生成简历',
})

export const AI_QUICK_ACTIONS = Object.freeze([
  {
    key: 'generate',
    label: '生成简历',
    icon: 'Document',
    defaultReadProfile: true,
    prompt: '请结合目标岗位要求和我的基础简历素材，帮我生成一份针对性的正式简历草案。',
  },
  {
    key: 'recommend',
    label: '推荐素材',
    icon: 'Search',
    defaultReadProfile: true,
    prompt: '请从我的基础简历中挑选与当前岗位最匹配的项目亮点与经历，并说明推荐理由。',
  },
  {
    key: 'optimize',
    label: '优化简历',
    icon: 'MagicStick',
    defaultReadProfile: false,
    prompt: '请阅读当前正式简历正文，结合目标岗位给出具体的表达优化与量化改写建议。',
  },
])

export const SETTINGS_TERMS = Object.freeze({
  title: '个人设置',
  profile: '账号资料',
  templates: '简历模板',
  aiModels: 'AI 模型配置',
  aiUsage: 'AI 用量与费用',
  changeAvatar: '更换头像',
  username: '用户名',
  changePassword: '修改密码',
  currentPassword: '当前密码',
  newPassword: '新密码',
  confirmPassword: '确认新密码',
  updateAndRelogin: '更新并重新登录',
})
