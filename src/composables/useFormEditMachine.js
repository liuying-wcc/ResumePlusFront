import { computed, ref } from 'vue'

/**
 * 稳定序列化值（递归排序对象键），用于表单脏检查，避免字段顺序变化触发误判。
 */
export function stableSerialize(value) {
  if (value === null || value === undefined) return 'null'
  if (typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`
  }
  const keys = Object.keys(value).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`).join(',')}}`
}

/**
 * 表单编辑状态机（creating / viewing / editing / saving）+ 快照脏检查。
 *
 * 状态流转：
 * - 无已有数据时：creating（输入框可直接编辑；无「编辑」按钮；发生改动后可点「保存」）
 * - 已有数据且开启查看/编辑切换时：
 *   viewing（输入框只读/禁用，「编辑」可点，「保存」禁用）
 *   ── 点击「编辑」──▶ editing（「编辑」禁用，输入框解锁；仅当内容相对快照变动时「保存」可点）
 *   ── 点击「保存」──▶ saving（「编辑」与「保存」均禁用，展示加载态）
 *   ── 保存成功 ──▶ viewing（或清空后回到 creating），刷新基线快照
 *   ── 保存失败 ──▶ 回到提交前的 editing / creating，完整保留用户输入以便重试
 *   ── 点击「取消」──▶ 还原基线快照并回到 viewing
 *
 * - 关闭查看/编辑切换（requireEditToggle: false，如弹窗/行内表单打开即编辑）：
 *   直接处于 creating 或 editing，仍受快照脏检查约束（未变动不可点保存）。
 *
 * @param {object} options
 * @param {() => any} options.getSnapshot 读取当前表单规范化快照的函数（需依赖响应式状态）
 * @param {boolean} [options.requireEditToggle=false] 已有内容时是否先处于查看态，需点击「编辑」才解锁
 * @param {boolean} [options.allowSaveCleanOnCreate=false] 新建态未改默认值时是否允许直接保存（如预设模板新建）
 */
export function useFormEditMachine(options) {
  const {
    getSnapshot,
    requireEditToggle = false,
    allowSaveCleanOnCreate = false,
  } = options

  const mode = ref('creating')
  const modeBeforeSave = ref('creating')
  const baselineSerialized = ref('')

  const currentSerialized = computed(() => stableSerialize(getSnapshot()))
  const isDirty = computed(() => currentSerialized.value !== baselineSerialized.value)

  const isViewing = computed(() => mode.value === 'viewing')
  const isEditing = computed(() => mode.value === 'editing')
  const isCreating = computed(() => mode.value === 'creating')
  const isSaving = computed(() => mode.value === 'saving')

  /** 表单字段是否应禁用（查看态或保存中禁用） */
  const fieldsDisabled = computed(() => isViewing.value || isSaving.value)

  /** 是否显示「编辑」按钮（仅启用切换模式且非新建态时展示） */
  const showEditButton = computed(() => requireEditToggle && !isCreating.value)

  /** 「编辑」按钮是否可点击（仅查看态可点击；编辑中与保存中不可点） */
  const canEdit = computed(() => requireEditToggle && isViewing.value)

  /** 「保存」按钮是否可点击（保存中/查看态不可点；内容无变动不可点，除非新建态显式允许） */
  const canSave = computed(() => {
    if (isSaving.value || isViewing.value) return false
    if (isCreating.value && allowSaveCleanOnCreate) return true
    return isDirty.value
  })

  /** 同步最新已持久化的表单基线，并按是否有内容切入目标态 */
  function syncBaseline({ hasContent = false } = {}) {
    baselineSerialized.value = stableSerialize(getSnapshot())
    if (hasContent) {
      mode.value = requireEditToggle ? 'viewing' : 'editing'
    } else {
      mode.value = 'creating'
    }
    modeBeforeSave.value = mode.value
  }

  /** 查看态点击「编辑」进入编辑态 */
  function enterEdit() {
    if (!canEdit.value) return false
    mode.value = 'editing'
    modeBeforeSave.value = 'editing'
    return true
  }

  /** 点击「保存」进入保存中（防止并发连点） */
  function startSaving() {
    if (!canSave.value) return false
    modeBeforeSave.value = mode.value
    mode.value = 'saving'
    return true
  }

  /** 保存成功：以最新内容作为基线，回到 viewing（有内容）或 creating（无内容） */
  function finishSaving({ hasContent = true } = {}) {
    syncBaseline({ hasContent })
  }

  /** 保存失败：退回提交前的编辑/新建态，保留用户全部输入 */
  function failSaving() {
    if (mode.value !== 'saving') return
    mode.value = modeBeforeSave.value === 'viewing' ? 'editing' : modeBeforeSave.value
  }

  /** 取消编辑：外层还原草稿后调用，切回查看态（若原本为新建态则保持 creating 并重刷基线） */
  function cancelEdit({ hasContent = true } = {}) {
    syncBaseline({ hasContent })
  }

  return {
    mode,
    isDirty,
    isViewing,
    isEditing,
    isCreating,
    isSaving,
    fieldsDisabled,
    showEditButton,
    canEdit,
    canSave,
    syncBaseline,
    enterEdit,
    startSaving,
    finishSaving,
    failSaving,
    cancelEdit,
  }
}
