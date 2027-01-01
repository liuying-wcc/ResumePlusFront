<template>
  <section class="models-panel" :aria-label="SETTINGS_TERMS.aiModels">
    <header class="panel-header">
      <h2>{{ SETTINGS_TERMS.aiModels }}</h2>
      <div v-if="loaded && !loadError" class="default-meta" role="status">
        <span class="default-label">默认模型</span>
        <span class="default-value">{{ settings.defaultModelName || '未设置' }}</span>
      </div>
    </header>

    <FeedbackBanner
      v-if="loaded && !loadError && !settings.cryptoConfigured"
      tone="warning"
      compact
      title="未配置本机密钥加密主密钥"
      description="请在后端本地配置 AI_CRYPTO_MASTER_KEY 并重启后端服务后再保存本机 API Key；当前可继续浏览配置或沿用环境变量密钥。"
    />

    <FeedbackBanner
      v-if="loaded && !loadError && !settings.aiServiceReachable"
      tone="info"
      compact
      title="AI 服务未启动"
      description="模型配置仍可查看与编辑；启动 ResumePlusAI 后即可进行连接测试并自动识别内置环境变量密钥。"
    />

    <ListSkeleton v-if="loading && !loaded" :rows="4" label="正在加载 AI 模型配置…" />

    <StatePanel
      v-else-if="loadError && !loaded"
      variant="error"
      title="AI 模型配置加载失败"
      :description="loadError"
      action-text="重新加载"
      :loading="loading"
      @action="loadSettings"
    />

    <template v-else>
      <div class="models-body">
        <!-- 左内嵌面板：供应商目录 -->
        <aside class="provider-pane" aria-label="供应商列表">
          <div class="pane-head">
            <h3>供应商</h3>
          </div>

          <div class="provider-list" role="tablist" aria-label="模型供应商">
            <button
              v-for="provider in settings.providers"
              :key="provider.id"
              type="button"
              role="tab"
              class="provider-item"
              :class="{ 'is-active': provider.id === selectedProviderId }"
              :aria-selected="provider.id === selectedProviderId"
              @click="selectedProviderId = provider.id"
            >
              <span class="provider-item-body">
                <span class="provider-item-name">{{ provider.name }}</span>
                <span class="provider-item-sub">
                  <span
                    class="status-dot"
                    :class="provider.keyConfigured ? 'is-ready' : 'is-empty'"
                    aria-hidden="true"
                  />
                  <span>{{ providerSummaryText(provider) }}</span>
                </span>
              </span>
              <el-icon class="provider-arrow" aria-hidden="true"><ArrowRight /></el-icon>
            </button>
          </div>

          <el-button plain class="add-provider-btn" :icon="Plus" @click="openCreateProvider">
            自定义供应商
          </el-button>
        </aside>

        <!-- 右内嵌面板：当前供应商信息 + 模型列表（同一卡片内分隔） -->
        <div v-if="activeProvider" class="detail-pane">
          <section class="provider-info-block" aria-label="供应商信息">
            <div class="detail-head">
              <h3>{{ activeProvider.name }}</h3>
              <div class="detail-head-actions">
                <el-button plain size="small" @click="openEditProvider(activeProvider)">
                  编辑供应商
                </el-button>
                <el-button
                  v-if="!activeProvider.builtin"
                  plain
                  size="small"
                  class="subtle-danger-btn"
                  @click="handleDeleteProvider(activeProvider)"
                >
                  删除
                </el-button>
              </div>
            </div>

            <dl class="meta-list">
              <div class="meta-row">
                <dt>接口地址</dt>
                <dd class="meta-url">{{ activeProvider.baseUrl }}</dd>
              </div>

              <div class="meta-row">
                <dt>API Key</dt>
                <dd class="meta-key-row">
                  <span class="key-status-text" :class="`is-${activeProvider.keySource}`">
                    {{ keyStatusText(activeProvider) }}
                  </span>
                  <div class="key-actions">
                    <el-button
                      plain
                      size="small"
                      :disabled="!settings.cryptoConfigured"
                      @click="openKeyDialog(activeProvider)"
                    >
                      {{ activeProvider.hasDbKey ? '更换密钥' : '配置密钥' }}
                    </el-button>
                    <el-button
                      v-if="activeProvider.hasDbKey"
                      text
                      size="small"
                      class="subtle-danger-btn"
                      :loading="clearingKeyProviderId === activeProvider.id"
                      :disabled="clearingKeyProviderId === activeProvider.id"
                      @click="handleClearApiKey(activeProvider)"
                    >
                      清除密钥
                    </el-button>
                  </div>
                </dd>
              </div>
            </dl>
          </section>

          <div class="section-divider" />

          <section class="model-list-block" aria-label="模型列表">
            <div class="model-head">
              <h4>模型列表</h4>
              <el-button
                class="soft-action-btn"
                size="small"
                :icon="Plus"
                @click="openCreateModel(activeProvider)"
              >
                添加模型
              </el-button>
            </div>

            <StatePanel
              v-if="!activeProvider.models.length"
              variant="empty"
              compact
              title="该供应商下暂无模型"
              description="点击右上角「添加模型」，填写上游模型标识后即可启用与测试。"
              action-text="添加模型"
              action-type="default"
              @action="openCreateModel(activeProvider)"
            />

            <div v-else class="model-table-wrap">
              <table class="model-table">
                <thead>
                  <tr>
                    <th scope="col">模型名称</th>
                    <th scope="col" class="col-center">启用</th>
                    <th scope="col" class="col-center">默认模型</th>
                    <th scope="col">连接测试</th>
                    <th scope="col" class="col-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="model in activeProvider.models" :key="model.id">
                    <td>
                      <div class="model-name-cell">
                        <strong class="model-display-name">{{ model.modelName }}</strong>
                        <span class="model-id-sub">{{ model.modelId }}</span>
                      </div>
                    </td>

                    <td class="col-center">
                      <el-switch
                        :model-value="model.enabled"
                        :loading="togglingModelIds.has(model.id)"
                        :disabled="togglingModelIds.has(model.id)"
                        :aria-label="`启用或停用 ${model.modelName}`"
                        @change="(val) => handleToggleEnabled(model, Boolean(val))"
                      />
                    </td>

                    <td class="col-center">
                      <span v-if="model.isDefault" class="default-pill">默认</span>
                      <el-button
                        v-else-if="model.enabled"
                        text
                        size="small"
                        class="primary-ghost-btn"
                        :loading="defaultingModelId === model.id"
                        :disabled="defaultingModelId !== null"
                        @click="handleSetDefault(model)"
                      >
                        设为默认
                      </el-button>
                      <span v-else class="muted-dash">—</span>
                    </td>

                    <td>
                      <div class="test-cell">
                        <el-tooltip
                          :content="testDisabledReason(activeProvider)"
                          :disabled="!testDisabledReason(activeProvider)"
                          placement="top"
                        >
                          <span>
                            <el-button
                              text
                              size="small"
                              class="primary-ghost-btn"
                              :loading="testingModelIds.has(model.id)"
                              :disabled="
                                Boolean(testDisabledReason(activeProvider)) ||
                                testingModelIds.has(model.id)
                              "
                              @click="handleTestModel(model)"
                            >
                              {{ testingModelIds.has(model.id) ? '测试中' : '测试连接' }}
                            </el-button>
                          </span>
                        </el-tooltip>

                        <el-tooltip
                          v-if="model.lastTestStatus === 'failed' && model.lastTestError"
                          :content="model.lastTestError"
                          placement="top"
                        >
                          <span class="test-status is-failed">失败</span>
                        </el-tooltip>
                        <span
                          v-else
                          class="test-status"
                          :class="`is-${model.lastTestStatus || 'untested'}`"
                        >
                          {{ testStatusText(model) }}
                        </span>
                      </div>
                    </td>

                    <td class="col-right">
                      <div class="row-actions">
                        <el-button text size="small" @click="openEditModel(model)">编辑</el-button>
                        <el-button
                          v-if="!model.builtin"
                          text
                          size="small"
                          class="subtle-danger-btn"
                          @click="handleDeleteModel(model)"
                        >
                          删除
                        </el-button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <footer class="panel-footer">
        <p class="panel-footnote">测试连接可能产生费用（不计入历史用量账单）。</p>
      </footer>
    </template>

    <!-- 新增 / 编辑供应商弹窗 -->
    <el-dialog
      v-model="providerDialog.open"
      :title="providerDialog.isEdit ? '编辑供应商' : '自定义供应商'"
      width="540px"
      destroy-on-close
      :close-on-click-modal="!providerMachine.isSaving.value"
      :close-on-press-escape="!providerMachine.isSaving.value"
    >
      <div v-if="!providerDialog.isEdit" class="preset-bar">
        <span class="preset-label">官方常用快捷填充：</span>
        <div class="preset-chips">
          <button
            v-for="preset in OFFICIAL_PROVIDER_PRESETS"
            :key="preset.name"
            type="button"
            class="preset-chip"
            @click="applyProviderPreset(preset)"
          >
            {{ preset.name }}
          </button>
        </div>
      </div>

      <el-form label-position="top" @submit.prevent="submitProvider">
        <el-form-item label="供应商名称" required>
          <el-input
            v-model="providerDialog.form.name"
            :disabled="providerDialog.builtin || providerMachine.isSaving.value"
            maxlength="80"
            placeholder="例如：OpenAI / 月之暗面 Kimi / 本地 Ollama"
            @keydown.enter="onDialogEnter($event, submitProvider)"
          />
        </el-form-item>

        <el-form-item label="接口地址（OpenAI 兼容 Chat）" required>
          <el-input
            v-model="providerDialog.form.baseUrl"
            :disabled="providerMachine.isSaving.value"
            maxlength="255"
            placeholder="例如：https://api.openai.com/v1"
            @keydown.enter="onDialogEnter($event, submitProvider)"
          />
          <p class="form-hint">
            远程服务须使用 HTTPS；本机服务（localhost / 127.0.0.1）可使用 HTTP。修改地址后将重置该供应商下模型的测试状态。
          </p>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button
          :disabled="providerMachine.isSaving.value"
          @click="providerDialog.open = false"
        >
          取消
        </el-button>
        <el-button
          type="primary"
          :loading="providerMachine.isSaving.value"
          :disabled="!providerMachine.canSave.value"
          @click="submitProvider"
        >
          {{ providerDialog.isEdit ? '保存修改' : '添加供应商' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 配置 / 更换 API Key 弹窗 -->
    <el-dialog
      v-model="keyDialog.open"
      :title="keyDialog.hasDbKey ? `更换密钥 · ${keyDialog.providerName}` : `配置密钥 · ${keyDialog.providerName}`"
      width="500px"
      destroy-on-close
      :close-on-click-modal="!keyMachine.isSaving.value"
      :close-on-press-escape="!keyMachine.isSaving.value"
    >
      <el-form label-position="top" @submit.prevent="submitApiKey">
        <el-form-item label="API Key" required>
          <el-input
            v-model="keyDialog.apiKey"
            type="password"
            show-password
            autocomplete="new-password"
            :disabled="keyMachine.isSaving.value"
            maxlength="512"
            placeholder="请输入完整的 API Key"
            @keydown.enter="onDialogEnter($event, submitApiKey)"
          />
          <p class="form-hint">
            密钥经 AES-256-GCM 加密后仅保存在本机数据库，保存后页面只显示配置状态不回显；更换后会重置该供应商下模型的测试状态。
          </p>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button :disabled="keyMachine.isSaving.value" @click="keyDialog.open = false">
          取消
        </el-button>
        <el-button
          type="primary"
          :loading="keyMachine.isSaving.value"
          :disabled="!keyMachine.canSave.value"
          @click="submitApiKey"
        >
          保存密钥
        </el-button>
      </template>
    </el-dialog>

    <!-- 新增 / 编辑模型弹窗 -->
    <el-dialog
      v-model="modelDialog.open"
      :title="modelDialog.isEdit ? '编辑模型' : `添加模型 · ${activeProvider?.name || ''}`"
      width="520px"
      destroy-on-close
      :close-on-click-modal="!modelMachine.isSaving.value"
      :close-on-press-escape="!modelMachine.isSaving.value"
    >
      <el-form label-position="top" @submit.prevent="submitModel">
        <el-form-item label="模型名称" required>
          <el-input
            v-model="modelDialog.form.modelName"
            :disabled="modelMachine.isSaving.value"
            maxlength="100"
            placeholder="用于界面展示，例如：GPT-4.1 / Qwen-Plus"
            @keydown.enter="onDialogEnter($event, submitModel)"
          />
        </el-form-item>

        <el-form-item label="模型标识（model_id）" required>
          <el-input
            v-model="modelDialog.form.modelId"
            :disabled="modelDialog.builtin || modelMachine.isSaving.value"
            maxlength="128"
            placeholder="上游接口传入的 model 参数，例如：gpt-4.1 / qwen-plus"
            @keydown.enter="onDialogEnter($event, submitModel)"
          />
          <p v-if="!modelDialog.builtin" class="form-hint">
            使用官方接口地址且模型标识在公开价目表内时，用量页会自动按官方单价估算费用；其余模型费用记为未知。
          </p>
        </el-form-item>

        <div class="token-limit-grid">
          <el-form-item label="上下文上限（Token）" required>
            <el-input-number
              v-model="modelDialog.form.contextLimit"
              class="full-width-number"
              :min="1024"
              :max="20000000"
              :step="8192"
              :controls="false"
              :disabled="modelMachine.isSaving.value"
            />
          </el-form-item>

          <el-form-item label="单次最大输出（Token）" required>
            <el-input-number
              v-model="modelDialog.form.maxOutputTokens"
              class="full-width-number"
              :min="128"
              :max="2000000"
              :step="1024"
              :controls="false"
              :disabled="modelMachine.isSaving.value"
            />
          </el-form-item>
        </div>
      </el-form>

      <template #footer>
        <el-button :disabled="modelMachine.isSaving.value" @click="modelDialog.open = false">
          取消
        </el-button>
        <el-button
          type="primary"
          :loading="modelMachine.isSaving.value"
          :disabled="!modelMachine.canSave.value"
          @click="submitModel"
        >
          {{ modelDialog.isEdit ? '保存修改' : '添加模型' }}
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { ArrowRight, Plus } from '@element-plus/icons-vue'
import {
  clearAiProviderApiKey,
  createAiModel,
  createAiProvider,
  deleteAiModel,
  deleteAiProvider,
  getAiSettings,
  setDefaultAiModel,
  testAiModel,
  toggleAiModelEnabled,
  updateAiModel,
  updateAiProvider,
  updateAiProviderApiKey,
} from '@/api/aiSettings'
import { SETTINGS_TERMS } from '@/constants/terms'
import { useFormEditMachine } from '@/composables/useFormEditMachine'
import { aiMessage } from '@/utils/aiError'
import { notifyError, notifySuccess } from '@/utils/feedback'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const OFFICIAL_PROVIDER_PRESETS = Object.freeze([
  { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { name: '月之暗面 Kimi', baseUrl: 'https://api.moonshot.cn/v1' },
  { name: '火山引擎豆包', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3' },
])

const loading = ref(false)
const loaded = ref(false)
const loadError = ref('')
const settings = ref({
  defaultModelCode: null,
  defaultModelName: null,
  cryptoConfigured: true,
  aiServiceReachable: true,
  providers: [],
})

const selectedProviderId = ref(null)
const togglingModelIds = ref(new Set())
const testingModelIds = ref(new Set())
const defaultingModelId = ref(null)
const clearingKeyProviderId = ref(null)
const latencyByModelId = ref({})

const activeProvider = computed(
  () =>
    settings.value.providers.find((item) => item.id === selectedProviderId.value) ||
    settings.value.providers[0] ||
    null,
)

// ===== 弹窗状态与脏检查 =====
const providerDialog = reactive({
  open: false,
  isEdit: false,
  id: null,
  builtin: false,
  form: { name: '', baseUrl: '' },
})
const providerMachine = useFormEditMachine({
  getSnapshot: () => ({
    name: providerDialog.form.name.trim(),
    baseUrl: providerDialog.form.baseUrl.trim(),
  }),
})

const keyDialog = reactive({
  open: false,
  providerId: null,
  providerName: '',
  hasDbKey: false,
  apiKey: '',
})
const keyMachine = useFormEditMachine({
  getSnapshot: () => ({ apiKey: keyDialog.apiKey.trim() }),
})

const modelDialog = reactive({
  open: false,
  isEdit: false,
  id: null,
  providerId: null,
  builtin: false,
  form: {
    modelName: '',
    modelId: '',
    contextLimit: 128000,
    maxOutputTokens: 8192,
  },
})
const modelMachine = useFormEditMachine({
  getSnapshot: () => ({
    modelName: modelDialog.form.modelName.trim(),
    modelId: modelDialog.form.modelId.trim(),
    contextLimit: Number(modelDialog.form.contextLimit || 0),
    maxOutputTokens: Number(modelDialog.form.maxOutputTokens || 0),
  }),
})

function providerSummaryText(provider) {
  const total = provider.models?.length || 0
  if (!provider.keyConfigured) return '未配置'
  return `已配置 · ${total} 个模型`
}

function keyStatusText(provider) {
  if (provider.keySource === 'db') return '已配置（本机加密）'
  if (provider.keySource === 'env') return '已配置（环境变量）'
  return '未配置'
}

function testStatusText(model) {
  if (model.lastTestStatus === 'passed') {
    const ms = latencyByModelId.value[model.id]
    return ms != null ? `已通过 · ${ms}ms` : '已通过'
  }
  if (model.lastTestStatus === 'failed') return '失败'
  return '未测试'
}

function testDisabledReason(provider) {
  if (!provider?.keyConfigured) return '请先配置该供应商的 API Key'
  if (!settings.value.aiServiceReachable) return 'AI 服务未启动，暂无法测试连接'
  return ''
}

function onDialogEnter(event, handler) {
  if (event.isComposing) return
  event.preventDefault()
  handler()
}

async function loadSettings(preferredProviderId = null) {
  loading.value = true
  loadError.value = ''
  try {
    const data = await getAiSettings()
    settings.value = data || {
      defaultModelCode: null,
      defaultModelName: null,
      cryptoConfigured: true,
      aiServiceReachable: false,
      providers: [],
    }
    loaded.value = true
    const providers = settings.value.providers || []
    const targetId = preferredProviderId ?? selectedProviderId.value
    if (targetId && providers.some((item) => item.id === targetId)) {
      selectedProviderId.value = targetId
    } else {
      selectedProviderId.value = providers[0]?.id ?? null
    }
  } catch (error) {
    loadError.value = error.message || '无法加载 AI 模型配置，请稍后重试'
  } finally {
    loading.value = false
  }
}

function applyProviderPreset(preset) {
  providerDialog.form.name = preset.name
  providerDialog.form.baseUrl = preset.baseUrl
}

function openCreateProvider() {
  providerDialog.isEdit = false
  providerDialog.id = null
  providerDialog.builtin = false
  providerDialog.form.name = ''
  providerDialog.form.baseUrl = ''
  providerMachine.syncBaseline({ hasContent: false })
  providerDialog.open = true
}

function openEditProvider(provider) {
  providerDialog.isEdit = true
  providerDialog.id = provider.id
  providerDialog.builtin = provider.builtin
  providerDialog.form.name = provider.name
  providerDialog.form.baseUrl = provider.baseUrl
  providerMachine.syncBaseline({ hasContent: true })
  providerDialog.open = true
}

async function submitProvider() {
  if (!providerMachine.canSave.value) return
  const payload = {
    name: providerDialog.form.name.trim(),
    baseUrl: providerDialog.form.baseUrl.trim(),
  }
  if (!payload.name || !payload.baseUrl) {
    notifyError('请完整填写供应商名称与接口地址')
    return
  }
  if (!providerMachine.startSaving()) return
  try {
    let targetId = providerDialog.id
    if (providerDialog.isEdit) {
      await updateAiProvider(providerDialog.id, payload)
      notifySuccess('供应商配置已保存')
    } else {
      targetId = await createAiProvider(payload)
      notifySuccess('已添加自定义供应商')
    }
    providerMachine.finishSaving({ hasContent: true })
    providerDialog.open = false
    await loadSettings(targetId)
  } catch {
    providerMachine.failSaving()
  }
}

async function handleDeleteProvider(provider) {
  try {
    await ElMessageBox.confirm(
      `确定删除自定义供应商「${provider.name}」吗？其名下 ${provider.models.length} 个模型配置与本机加密密钥将一并删除，但不影响历史用量与费用记录。`,
      '删除供应商',
      {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
      },
    )
  } catch {
    return
  }
  try {
    await deleteAiProvider(provider.id)
    notifySuccess(`已删除供应商「${provider.name}」`)
    await loadSettings()
  } catch {
    // 统一请求层已提示错误
  }
}

function openKeyDialog(provider) {
  keyDialog.providerId = provider.id
  keyDialog.providerName = provider.name
  keyDialog.hasDbKey = provider.hasDbKey
  keyDialog.apiKey = ''
  keyMachine.syncBaseline({ hasContent: false })
  keyDialog.open = true
}

async function submitApiKey() {
  if (!keyMachine.canSave.value) return
  const raw = keyDialog.apiKey.trim()
  if (!raw) {
    notifyError('请输入完整的 API Key')
    return
  }
  if (!keyMachine.startSaving()) return
  try {
    await updateAiProviderApiKey(keyDialog.providerId, raw)
    notifySuccess('API Key 已加密保存')
    keyMachine.finishSaving({ hasContent: true })
    keyDialog.apiKey = ''
    keyDialog.open = false
    await loadSettings(keyDialog.providerId)
  } catch {
    keyMachine.failSaving()
  }
}

async function handleClearApiKey(provider) {
  const hint = provider.hasEnvKey
    ? '清除后将回退使用本机环境变量中的密钥，并重置名下模型的测试状态。'
    : '清除后该供应商下的模型将无法调用或测试，直到重新配置 API Key。'
  try {
    await ElMessageBox.confirm(
      `确定清除「${provider.name}」保存的本机 API Key 吗？${hint}`,
      '清除密钥',
      {
        type: 'warning',
        confirmButtonText: '确认清除',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }
  clearingKeyProviderId.value = provider.id
  try {
    await clearAiProviderApiKey(provider.id)
    notifySuccess('已清除本机保存的 API Key')
    await loadSettings(provider.id)
  } catch {
    // 统一请求层已提示错误
  } finally {
    clearingKeyProviderId.value = null
  }
}

function openCreateModel(provider) {
  modelDialog.isEdit = false
  modelDialog.id = null
  modelDialog.providerId = provider.id
  modelDialog.builtin = false
  modelDialog.form.modelName = ''
  modelDialog.form.modelId = ''
  modelDialog.form.contextLimit = 128000
  modelDialog.form.maxOutputTokens = 8192
  modelMachine.syncBaseline({ hasContent: false })
  modelDialog.open = true
}

function openEditModel(model) {
  modelDialog.isEdit = true
  modelDialog.id = model.id
  modelDialog.providerId = model.providerId
  modelDialog.builtin = model.builtin
  modelDialog.form.modelName = model.modelName
  modelDialog.form.modelId = model.modelId
  modelDialog.form.contextLimit = model.contextLimit
  modelDialog.form.maxOutputTokens = model.maxOutputTokens
  modelMachine.syncBaseline({ hasContent: true })
  modelDialog.open = true
}

async function submitModel() {
  if (!modelMachine.canSave.value) return
  const payload = {
    modelName: modelDialog.form.modelName.trim(),
    modelId: modelDialog.form.modelId.trim(),
    contextLimit: Number(modelDialog.form.contextLimit),
    maxOutputTokens: Number(modelDialog.form.maxOutputTokens),
  }
  if (!payload.modelName || !payload.modelId) {
    notifyError('请完整填写模型名称与模型标识')
    return
  }
  if (payload.maxOutputTokens >= payload.contextLimit) {
    notifyError('单次最大输出 Token 必须小于上下文上限')
    return
  }
  if (!modelMachine.startSaving()) return
  try {
    if (modelDialog.isEdit) {
      await updateAiModel(modelDialog.id, payload)
      notifySuccess('模型配置已保存')
    } else {
      await createAiModel(modelDialog.providerId, payload)
      notifySuccess('已添加模型')
    }
    modelMachine.finishSaving({ hasContent: true })
    modelDialog.open = false
    await loadSettings(modelDialog.providerId)
  } catch {
    modelMachine.failSaving()
  }
}

async function handleDeleteModel(model) {
  try {
    await ElMessageBox.confirm(
      `确定删除自定义模型「${model.modelName}」吗？删除后不可恢复，但不影响历史用量与费用统计。`,
      '删除模型',
      {
        type: 'warning',
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
      },
    )
  } catch {
    return
  }
  try {
    await deleteAiModel(model.id)
    notifySuccess(`已删除模型「${model.modelName}」`)
    await loadSettings(model.providerId)
  } catch {
    // 统一请求层已提示错误
  }
}

async function handleToggleEnabled(model, nextEnabled) {
  const nextSet = new Set(togglingModelIds.value)
  nextSet.add(model.id)
  togglingModelIds.value = nextSet
  try {
    await toggleAiModelEnabled(model.id, nextEnabled)
    await loadSettings(model.providerId)
    notifySuccess(nextEnabled ? `已启用 ${model.modelName}` : `已停用 ${model.modelName}`)
  } catch {
    // 统一请求层已提示错误
  } finally {
    const doneSet = new Set(togglingModelIds.value)
    doneSet.delete(model.id)
    togglingModelIds.value = doneSet
  }
}

async function handleSetDefault(model) {
  defaultingModelId.value = model.id
  try {
    await setDefaultAiModel(model.id)
    await loadSettings(model.providerId)
    notifySuccess(`已将 ${model.modelName} 设为默认模型`)
  } catch {
    // 统一请求层已提示错误
  } finally {
    defaultingModelId.value = null
  }
}

async function handleTestModel(model) {
  const nextSet = new Set(testingModelIds.value)
  nextSet.add(model.id)
  testingModelIds.value = nextSet
  try {
    const result = await testAiModel(model.id)
    if (result?.ok) {
      if (result.latencyMs != null) {
        latencyByModelId.value = { ...latencyByModelId.value, [model.id]: result.latencyMs }
      }
      notifySuccess(
        result.latencyMs != null
          ? `${model.modelName} 连接测试通过（${result.latencyMs}ms）`
          : `${model.modelName} 连接测试通过`,
      )
    } else {
      notifyError(result?.errorMessage || '连接测试失败，请检查配置')
    }
    await loadSettings(model.providerId)
  } catch (error) {
    notifyError(aiMessage(error, '连接测试未完成，请检查 AI 服务状态'))
  } finally {
    const doneSet = new Set(testingModelIds.value)
    doneSet.delete(model.id)
    testingModelIds.value = doneSet
  }
}

onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
/* 与 TemplateManageView 统一：右栏整张主白卡，撑满与左侧导航等高对齐 */
.models-panel {
  flex: 1;
  min-width: 0;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.panel-header h2 {
  margin: 0;
  font-size: var(--font-size-section);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.default-meta {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-sm);
  font-size: var(--font-size-description);
}

.default-label {
  color: var(--color-text-muted);
}

.default-value {
  color: var(--color-text-secondary);
  font-weight: 500;
}

.models-body {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  gap: var(--space-lg);
  align-items: stretch;
}

/* 左侧内嵌供应商面板（无冗余阴影，与右侧等高） */
.provider-pane {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
}

.pane-head {
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.pane-head h3 {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.provider-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.provider-item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
  padding: var(--space-md) var(--space-md);
  border: 0;
  border-radius: var(--button-radius);
  background: transparent;
  text-align: left;
  transition: background-color var(--duration-fast);
}

.provider-item:hover {
  background: var(--color-row-hover);
}

.provider-item.is-active {
  background: var(--color-primary-soft);
}

.provider-item.is-active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 999px;
  background: var(--color-primary-hover);
}

.provider-item-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  min-width: 0;
}

.provider-item-name {
  font-size: var(--font-size-body);
  font-weight: 500;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.provider-item.is-active .provider-item-name {
  font-weight: 600;
  color: var(--color-primary-hover);
}

.provider-item-sub {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.is-ready {
  background: var(--color-success);
}

.status-dot.is-empty {
  background: var(--color-border-strong);
}

.provider-arrow {
  opacity: 0;
  font-size: var(--font-size-caption);
  color: var(--color-primary-hover);
  flex-shrink: 0;
  transition: opacity var(--duration-fast);
}

.provider-item.is-active .provider-arrow {
  opacity: 1;
}

.add-provider-btn {
  width: 100%;
  margin-top: auto;
}

/* 右侧单张内嵌详情面板：供应商信息与模型列表以细线上下分区 */
.detail-pane {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  padding: var(--space-xl);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
}

.provider-info-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.detail-head h3 {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.detail-head-actions {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.detail-head-actions :deep(.el-button) {
  margin-left: 0;
}

.meta-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  margin: 0;
}

.meta-row {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: var(--space-md);
  align-items: center;
}

.meta-row dt {
  font-size: var(--font-size-description);
  color: var(--color-text-muted);
}

.meta-row dd {
  margin: 0;
  min-width: 0;
}

.meta-url {
  font-size: var(--font-size-body);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.meta-key-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.key-status-text {
  font-size: var(--font-size-body);
  color: var(--color-text);
}

.key-status-text.is-none {
  color: var(--color-text-muted);
}

.key-actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.key-actions :deep(.el-button) {
  margin-left: 0;
}

.section-divider {
  border-top: 1px solid var(--color-border);
}

.model-list-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.model-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.model-head h4 {
  margin: 0;
  font-size: var(--font-size-body);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.soft-action-btn.el-button {
  --el-button-bg-color: var(--color-primary-soft);
  --el-button-border-color: transparent;
  --el-button-text-color: var(--color-primary-hover);
  --el-button-hover-bg-color: color-mix(in srgb, var(--color-primary), white 82%);
  --el-button-hover-border-color: color-mix(in srgb, var(--color-primary), white 65%);
  --el-button-hover-text-color: var(--color-primary-hover);
}

.model-table-wrap {
  width: 100%;
  overflow-x: auto;
}

.model-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-description);
}

.model-table th {
  padding: var(--space-sm) var(--space-md);
  background: var(--color-background);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
}

.model-table th:first-child {
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
}

.model-table th:last-child {
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.model-table td {
  padding: var(--space-lg) var(--space-md);
  border-bottom: 1px solid var(--color-border);
  vertical-align: middle;
}

.model-table tbody tr:last-child td {
  border-bottom: none;
}

.model-table tbody tr:hover td {
  background: var(--color-row-hover);
}

.model-table th.col-center,
.model-table td.col-center {
  text-align: center;
}

.model-table th.col-right,
.model-table td.col-right {
  text-align: right;
}

.model-name-cell {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  min-width: 0;
}

.model-display-name {
  font-size: var(--font-size-body);
  color: var(--color-text);
  font-weight: 600;
  line-height: var(--line-height-heading);
}

.model-id-sub {
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.default-pill {
  display: inline-flex;
  align-items: center;
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-caption);
  font-weight: 600;
  white-space: nowrap;
}

.primary-ghost-btn.el-button {
  color: var(--color-primary);
  font-weight: 500;
}

.primary-ghost-btn.el-button:hover:not(.is-disabled) {
  color: var(--color-primary-hover);
  background: var(--color-primary-soft);
}

.muted-dash {
  color: var(--color-text-muted);
}

.test-cell {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.test-status {
  font-size: var(--font-size-caption);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.test-status.is-passed {
  color: var(--color-success);
  font-weight: 500;
}

.test-status.is-failed {
  color: var(--color-danger);
  font-weight: 500;
  text-decoration: underline dashed;
  text-underline-offset: 3px;
  cursor: help;
}

.test-status.is-untested {
  color: var(--color-text-muted);
}

.row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-xs);
}

.row-actions :deep(.el-button) {
  margin-left: 0;
}

.panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding-top: var(--space-xs);
}

.panel-footnote {
  margin: 0;
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}

.preset-bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin-bottom: var(--space-lg);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  border: 1px solid var(--color-border);
}

.preset-label {
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
}

.preset-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.preset-chip {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast),
    color var(--duration-fast);
}

.preset-chip:hover {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
}

.form-hint {
  margin: var(--space-xs) 0 0;
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  line-height: var(--line-height-body);
}

.token-limit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}

.full-width-number {
  width: 100%;
}

@media (max-width: 1200px) {
  .models-body {
    grid-template-columns: 1fr;
  }
}
</style>
