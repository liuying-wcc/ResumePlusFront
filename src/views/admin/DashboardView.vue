<template>
  <div class="admin-page">
    <AdminNav />

    <div class="page-body">
      <h2 class="page-title">仪表盘</h2>
      <div v-loading="loading" class="stat-grid">
        <div v-for="s in stats" :key="s.label" class="stat-card">
          <div class="stat-value" :style="{ color: s.color }">{{ s.value }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import { getDashboard } from '@/api/admin'

const loading = ref(false)
const data = ref(null)

const stats = computed(() => {
  const d = data.value || {}
  return [
    { label: '用户总数', value: d.userCount ?? 0, color: '#409eff' },
    { label: '求职者', value: d.applicantCount ?? 0, color: '#67c23a' },
    { label: '招聘者', value: d.recruiterCount ?? 0, color: '#e6a23c' },
    { label: '企业数', value: d.companyCount ?? 0, color: '#909399' },
    { label: '待审核企业', value: d.pendingCompanyCount ?? 0, color: '#f56c6c' },
    { label: '职位数', value: d.jobCount ?? 0, color: '#9c27b0' },
    { label: '投递数', value: d.applicationCount ?? 0, color: '#00bcd4' },
  ]
})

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
.admin-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
}

.page-title {
  margin: 0 0 20px;
  font-size: 22px;
  color: #303133;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
}

.stat-card {
  background: #fff;
  border-radius: 10px;
  padding: 24px 16px;
  text-align: center;
  border: 1px solid #ebeef5;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
}

.stat-label {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
}
</style>
