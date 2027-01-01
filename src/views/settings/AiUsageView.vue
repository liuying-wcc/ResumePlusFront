<template>
  <section class="usage-panel" :aria-label="SETTINGS_TERMS.aiUsage">
    <header class="panel-header">
      <h2>{{ SETTINGS_TERMS.aiUsage }}</h2>

      <div class="toolbar-controls">
        <div class="segmented-control" role="group" aria-label="统计时间范围">
          <button
            v-for="item in RANGE_OPTIONS"
            :key="item.value"
            type="button"
            class="segmented-item"
            :class="{ 'is-active': filters.range === item.value }"
            :aria-pressed="filters.range === item.value"
            @click="selectRange(item.value)"
          >
            {{ item.label }}
          </button>
        </div>

        <el-date-picker
          v-if="filters.range === 'custom'"
          v-model="filters.customRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :disabled-date="disableFutureDates"
          :clearable="false"
          class="custom-date-picker"
          @change="handleCustomRangeChange"
        />

        <el-select
          v-model="filters.modelCode"
          class="model-filter"
          clearable
          placeholder="全部模型"
          @change="loadUsage"
        >
          <el-option
            v-for="opt in usage.modelOptions"
            :key="opt.modelCode"
            :label="opt.configured ? opt.modelName : `${opt.modelName}（已移除）`"
            :value="opt.modelCode"
          />
        </el-select>

        <el-button plain :disabled="isDefaultFilter" @click="resetFilters">重置</el-button>
      </div>
    </header>

    <ListSkeleton v-if="loading && !loaded" :rows="4" label="正在加载 AI 用量与费用…" />

    <StatePanel
      v-else-if="loadError"
      variant="error"
      title="用量数据加载失败"
      :description="loadError"
      action-text="重新加载"
      :loading="loading"
      @action="loadUsage"
    />

    <StatePanel
      v-else-if="!usage.hasAnyHistory"
      variant="empty"
      title="暂无 AI 调用记录"
      description="配置可用模型并在正式简历编辑器中使用 AI 助手后，这里会按模型与币种自动汇总调用次数、Token 与费用。"
      action-text="前往模型配置"
      @action="goModelSettings"
    />

    <template v-else>
      <section class="stats-grid" aria-label="用量汇总指标">
        <OverviewStatCard label="费用汇总" stacked tone="soft">
          <div v-if="usage.costTotals.length" class="cost-lines">
            <div
              v-for="(line, idx) in usage.costTotals"
              :key="`${line.currency}-${line.costSource}`"
              class="cost-line"
            >
              <strong class="cost-amount" :class="{ 'is-primary-line': idx === 0 }">
                {{ formatCurrencyAmount(line.currency, line.amount) }}
              </strong>
              <span class="cost-source-tag">{{ costSourceLabel(line.costSource) }}</span>
            </div>
          </div>
          <strong v-else-if="usage.unknownCostCalls > 0" class="cost-fallback">未知</strong>
          <strong v-else class="cost-fallback">—</strong>
        </OverviewStatCard>

        <OverviewStatCard label="调用次数" stacked :count="count(usage.totalCalls)" />

        <OverviewStatCard
          label="输入 Token"
          stacked
          :count="count(usage.totalInputTokens)"
          :caption="
            usage.totalCacheReadTokens > 0 ? `含缓存命中 ${count(usage.totalCacheReadTokens)}` : ''
          "
        />

        <OverviewStatCard label="输出 Token" stacked :count="count(usage.totalOutputTokens)" />
      </section>

      <section class="breakdown-section" aria-label="按模型汇总">
        <div class="section-head">
          <h3>按模型汇总</h3>
          <div class="section-head-right">
            <span v-if="loading" class="refreshing-note">刷新中…</span>
            <span v-if="usage.startDate && usage.endDate" class="date-range-text">
              {{ usage.startDate }} — {{ usage.endDate }}
            </span>
          </div>
        </div>

        <StatePanel
          v-if="!usage.byModel.length"
          variant="unmatched"
          compact
          title="当前筛选条件下暂无调用记录"
          description="尝试切换更大的时间范围或取消模型筛选。"
          action-text="重置筛选"
          @action="resetFilters"
        />

        <template v-else>
          <div class="usage-table-wrap">
            <table class="usage-table">
              <thead>
                <tr>
                  <th scope="col">模型</th>
                  <th scope="col" class="col-num">调用次数</th>
                  <th scope="col" class="col-num">输入 Token</th>
                  <th scope="col" class="col-num">输出 Token</th>
                  <th scope="col" class="col-num">费用</th>
                  <th scope="col" class="col-status">计费情况</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in usage.byModel" :key="row.modelCode">
                  <td>
                    <strong class="model-name">{{ row.modelName }}</strong>
                  </td>
                  <td class="col-num">{{ count(row.calls) }}</td>
                  <td class="col-num">
                    <div>{{ count(row.inputTokens) }}</div>
                    <div v-if="row.cacheReadTokens > 0" class="token-sub">
                      缓存 {{ count(row.cacheReadTokens) }}
                    </div>
                  </td>
                  <td class="col-num">{{ count(row.outputTokens) }}</td>
                  <td class="col-num">
                    <div v-if="row.costs.length" class="row-cost-lines">
                      <div
                        v-for="item in row.costs"
                        :key="`${item.currency}-${item.costSource}`"
                        class="row-cost-item"
                      >
                        {{ formatCurrencyAmount(item.currency, item.amount) }}
                      </div>
                    </div>
                    <span v-else class="muted-dash">—</span>
                  </td>
                  <td class="col-status">
                    <span class="billing-text" :class="`is-${row.billingStatus.toLowerCase()}`">
                      {{ billingStatusLabel(row.billingStatus) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <footer class="breakdown-footer">
            <p class="footer-note" :class="{ 'is-warning': usage.unknownCostCalls > 0 }">
              <template v-if="usage.unknownCostCalls > 0">
                {{ count(usage.unknownCostCalls) }} 次调用费用未知，已计入用量。
              </template>
              <template v-else>
                仅统计已结束的模型调用记录；不同币种及实际/估算费用分开展示。
              </template>
            </p>
            <span class="footer-count">共 {{ usage.byModel.length }} 个模型</span>
          </footer>
        </template>
      </section>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getAiUsage } from '@/api/aiSettings'
import { SETTINGS_TERMS } from '@/constants/terms'
import {
  billingStatusLabel,
  costSourceLabel,
  count,
  formatCurrencyAmount,
} from '@/utils/aiUsage'
import OverviewStatCard from '@/components/workspace/OverviewStatCard.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const RANGE_OPTIONS = Object.freeze([
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'custom', label: '自定义' },
])

const router = useRouter()

const loading = ref(false)
const loaded = ref(false)
const loadError = ref('')

const filters = reactive({
  range: '7d',
  customRange: [],
  modelCode: '',
})

const usage = ref({
  range: '7d',
  startDate: '',
  endDate: '',
  modelCode: null,
  hasAnyHistory: false,
  totalCalls: 0,
  totalInputTokens: 0,
  totalCacheReadTokens: 0,
  totalOutputTokens: 0,
  unknownCostCalls: 0,
  costTotals: [],
  byModel: [],
  modelOptions: [],
})

const isDefaultFilter = computed(() => filters.range === '7d' && !filters.modelCode)

function formatLocalYmd(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function disableFutureDates(date) {
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  return date.getTime() > endOfToday.getTime()
}

function selectRange(nextRange) {
  if (filters.range === nextRange) return
  filters.range = nextRange
  if (nextRange === 'custom') {
    if (!filters.customRange?.length) {
      const end = new Date()
      const start = new Date()
      start.setDate(end.getDate() - 6)
      filters.customRange = [formatLocalYmd(start), formatLocalYmd(end)]
    }
  }
  loadUsage()
}

function handleCustomRangeChange() {
  if (filters.customRange?.length === 2) {
    loadUsage()
  }
}

function resetFilters() {
  if (isDefaultFilter.value) return
  filters.range = '7d'
  filters.customRange = []
  filters.modelCode = ''
  loadUsage()
}

function goModelSettings() {
  router.push('/settings/models')
}

async function loadUsage() {
  const params = { range: filters.range }
  if (filters.range === 'custom') {
    if (filters.customRange?.length !== 2) return
    params.startDate = filters.customRange[0]
    params.endDate = filters.customRange[1]
  }
  if (filters.modelCode) {
    params.modelCode = filters.modelCode
  }

  loading.value = true
  loadError.value = ''
  try {
    const data = await getAiUsage(params)
    if (data) {
      usage.value = data
      loaded.value = true
    }
  } catch (error) {
    loadError.value = error.message || '无法加载 AI 用量与费用，请稍后重试'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadUsage()
})
</script>

<style scoped>
/* 与 TemplateManageView / AiModelSettingsView 统一：整张右栏主白卡，撑满与左栏等高对齐 */
.usage-panel {
  flex: 1;
  min-width: 0;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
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

.toolbar-controls {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.toolbar-controls :deep(.el-button) {
  margin-left: 0;
}

.segmented-control {
  display: inline-flex;
  align-items: center;
  padding: var(--space-2xs);
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: var(--button-radius);
  gap: var(--space-2xs);
}

.segmented-item {
  height: var(--control-height-sm);
  padding: 0 var(--space-md);
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  white-space: nowrap;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.segmented-item:hover:not(.is-active) {
  color: var(--color-text);
}

.segmented-item.is-active {
  background: var(--color-primary-hover);
  color: var(--color-surface);
  font-weight: 600;
}

.custom-date-picker {
  width: 248px;
}

.model-filter {
  width: 196px;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1.3fr repeat(3, minmax(0, 1fr));
  gap: var(--space-md);
  align-items: stretch;
}

.cost-lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.cost-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.cost-amount {
  font-size: var(--font-size-card);
  font-weight: 700;
  line-height: var(--line-height-heading);
  color: var(--color-primary-hover);
  font-variant-numeric: tabular-nums;
}

.cost-amount.is-primary-line {
  font-size: var(--font-size-page);
}

.cost-source-tag {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.cost-fallback {
  font-size: var(--font-size-page);
  font-weight: 700;
  line-height: var(--line-height-heading);
  color: var(--color-primary-hover);
}

/* 直接铺在主白卡内，不做白卡套白卡 */
.breakdown-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.section-head h3 {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.section-head-right {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-md);
}

.refreshing-note {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}

.date-range-text {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.usage-table-wrap {
  width: 100%;
  overflow-x: auto;
}

.usage-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-description);
}

.usage-table th {
  padding: var(--space-sm) var(--space-md);
  background: var(--color-background);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
}

.usage-table th:first-child {
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
}

.usage-table th:last-child {
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.usage-table td {
  padding: var(--space-lg) var(--space-md);
  border-bottom: 1px solid var(--color-border);
  vertical-align: middle;
}

.usage-table tbody tr:last-child td {
  border-bottom: none;
}

.usage-table tbody tr:hover td {
  background: var(--color-row-hover);
}

.usage-table th.col-num,
.usage-table td.col-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.usage-table th.col-status,
.usage-table td.col-status {
  text-align: center;
  white-space: nowrap;
}

.model-name {
  font-size: var(--font-size-body);
  color: var(--color-text);
  font-weight: 600;
}

.token-sub {
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
}

.row-cost-lines {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2xs);
}

.row-cost-item {
  font-weight: 700;
  color: var(--color-text);
}

.muted-dash {
  color: var(--color-text-muted);
}

.billing-text {
  font-size: var(--font-size-caption);
  font-weight: 500;
}

.billing-text.is-actual {
  color: var(--color-primary);
}

.billing-text.is-estimated {
  color: var(--color-text-secondary);
}

.billing-text.is-mixed,
.billing-text.is-partial_unknown,
.billing-text.is-unknown {
  color: var(--color-warning);
}

.breakdown-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  margin-top: auto;
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

.footer-note {
  margin: 0;
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}

.footer-note.is-warning {
  color: var(--color-warning);
}

.footer-count {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
