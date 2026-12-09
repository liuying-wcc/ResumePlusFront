<template>
  <AppBox class="admin-content">
    <AppBox class="page-body">
      <AppBox class="page-header">
        <AppHeading as="h1" class="page-title">运营仪表盘</AppHeading>
        <el-text class="component-text page-sub">数据实时统计 · 近 14 天趋势</el-text>
      </AppBox>

      <AppBox v-loading="loading" class="dash-body">
        <!-- KPI 卡片 -->
        <AppBox class="kpi-grid">
          <AppBox v-for="s in kpis" :key="s.label" class="kpi-card">
            <AppBox class="kpi-value" :style="{ color: s.color }">{{ s.value }}</AppBox>
            <AppBox class="kpi-label">{{ s.label }}</AppBox>
          </AppBox>
        </AppBox>

        <!-- 趋势 + 分布 -->
        <AppBox class="chart-row">
          <AppBox class="panel chart-main">
            <AppBox class="panel-title">近 14 天注册 / 投递趋势</AppBox>
            <BaseChart :option="trendOption" height="300px" />
          </AppBox>
          <AppBox class="panel chart-side">
            <AppBox class="panel-title">职位类型分布</AppBox>
            <BaseChart :option="jobTypeOption" height="300px" />
          </AppBox>
        </AppBox>

        <AppBox class="chart-row">
          <AppBox class="panel">
            <AppBox class="panel-title">投递状态分布</AppBox>
            <BaseChart :option="statusOption" height="260px" />
          </AppBox>
          <AppBox class="panel">
            <AppBox class="panel-title">职位城市 TOP</AppBox>
            <BaseChart :option="cityOption" height="260px" />
          </AppBox>
          <AppBox class="panel">
            <AppBox class="panel-title">最新注册用户</AppBox>
            <el-table :data="data?.recentUsers || []" size="small" max-height="260">
              <el-table-column prop="username" label="用户名" min-width="90" />
              <el-table-column label="角色" width="80">
                <template #default="{ row }">{{ userTypeText(row.userType) }}</template>
              </el-table-column>
              <el-table-column label="注册时间" min-width="110">
                <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
              </el-table-column>
            </el-table>
          </AppBox>
        </AppBox>

        <!-- 最新投递 -->
        <AppBox class="panel">
          <AppBox class="panel-title">最新投递</AppBox>
          <el-table :data="data?.recentApplications || []" size="small">
            <el-table-column prop="username" label="求职者" min-width="100" />
            <el-table-column prop="jobTitle" label="职位" min-width="140" />
            <el-table-column prop="companyName" label="企业" min-width="140" />
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag size="small" :type="appStatusTag(row.status)">{{
                  appStatusText(row.status)
                }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="投递时间" min-width="120">
              <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
            </el-table-column>
          </el-table>
        </AppBox>
      </AppBox>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import BaseChart from '@/components/common/BaseChart.vue'
import { getDashboard } from '@/api/admin'

const loading = ref(false)
const data = ref(null)

const themeStyle = getComputedStyle(document.documentElement)
const themeColor = (name) => themeStyle.getPropertyValue('--color-' + name).trim()
const colors = {
  primary: themeColor('primary'),
  success: themeColor('success'),
  warning: themeColor('warning'),
  danger: themeColor('danger'),
  muted: themeColor('text-muted'),
  accent: themeColor('accent'),
  blue: themeColor('chart-blue'),
  violet: themeColor('chart-violet'),
}
const PALETTE = [
  colors.primary,
  colors.accent,
  colors.blue,
  colors.violet,
  colors.warning,
  colors.success,
  colors.danger,
  colors.muted,
]

const kpis = computed(() => {
  const d = data.value || {}
  return [
    { label: '用户总数', value: d.userCount ?? 0, color: colors.primary },
    { label: '本月新增用户', value: d.monthNewUserCount ?? 0, color: colors.success },
    { label: '企业数', value: d.companyCount ?? 0, color: colors.muted },
    { label: '待审核企业', value: d.pendingCompanyCount ?? 0, color: colors.danger },
    { label: '职位数', value: d.jobCount ?? 0, color: colors.violet },
    { label: '投递数', value: d.applicationCount ?? 0, color: colors.blue },
    { label: '面试邀约数', value: d.interviewCount ?? 0, color: colors.warning },
  ]
})

const trendOption = computed(() => {
  const trend = data.value?.trend || []
  return {
    tooltip: { trigger: 'axis', confine: true },
    legend: {
      data: ['注册用户', '投递数'],
      top: 0,
      bottom: 'auto',
      textStyle: { color: colors.muted },
    },
    grid: { left: 12, right: 16, top: 48, bottom: 12, containLabel: true },
    xAxis: {
      type: 'category',
      data: trend.map((t) => t.date.slice(5)),
      axisLabel: { hideOverlap: true },
    },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        name: '注册用户',
        type: 'line',
        smooth: true,
        data: trend.map((t) => t.users),
        itemStyle: { color: colors.primary },
        areaStyle: { opacity: 0.08 },
      },
      {
        name: '投递数',
        type: 'line',
        smooth: true,
        data: trend.map((t) => t.applications),
        itemStyle: { color: colors.warning },
        areaStyle: { opacity: 0.08 },
      },
    ],
  }
})

function pieOption(list) {
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, type: 'scroll' },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '44%'],
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 1 },
        label: { show: false },
        data: list.map((x, i) => ({
          name: x.name,
          value: x.value,
          itemStyle: { color: PALETTE[i % PALETTE.length] },
        })),
      },
    ],
  }
}

const jobTypeOption = computed(() => pieOption(data.value?.jobTypeDist || []))
const statusOption = computed(() => pieOption(data.value?.appStatusDist || []))

const cityOption = computed(() => {
  const list = data.value?.cityTop || []
  // 横向条形（倒序）
  const names = [...list].reverse().map((x) => x.name)
  const vals = [...list].reverse().map((x) => x.value)
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 70, right: 20, top: 10, bottom: 20 },
    xAxis: { type: 'value', minInterval: 1 },
    yAxis: { type: 'category', data: names },
    series: [
      {
        type: 'bar',
        barWidth: 14,
        data: vals,
        itemStyle: { color: colors.primary, borderRadius: [0, 4, 4, 0] },
      },
    ],
  }
})

function userTypeText(t) {
  return { 1: '求职者', 2: '招聘者', 3: '管理员' }[t] || '-'
}

function appStatusText(s) {
  return { 1: '已投递', 2: '筛选中', 3: '面试中', 4: '已录用', 5: '不合适' }[s] || '-'
}

function appStatusTag(s) {
  return { 1: 'primary', 2: 'warning', 3: 'success', 4: 'success', 5: 'danger' }[s] || 'info'
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await getDashboard()
    if (res.code === 200) data.value = res.data
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.page-sub {
  font-size: 13px;
  color: var(--color-text-muted);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

.kpi-card {
  background: #fff;
  border-radius: 10px;
  padding: 20px 14px;
  text-align: center;
  border: 1px solid var(--color-border);
}

.kpi-value {
  font-size: 30px;
  font-weight: 700;
}

.kpi-label {
  margin-top: 6px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.chart-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.chart-row + .chart-row {
  grid-template-columns: 1fr 1fr 1fr;
}

.panel {
  background: #fff;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  padding: 16px;
}

.panel-title {
  font-weight: 600;
  font-size: 15px;
  color: var(--color-text);
  margin-bottom: 12px;
}
</style>
