<template>
  <AppBox class="pay-page">
    <ApplicantNav v-if="isApplicant" />
    <RecruiterNav v-else />

    <AppBox class="page-body">
      <!-- 我的权益 -->
      <AppBox v-if="privilege?.isVip" class="vip-banner">
        <AppBox class="vip-info">
          <el-text class="component-text vip-badge">已开通 {{ isApplicant ? '会员' : '企业版' }}</el-text>
          <el-text v-if="privilege.aiCredits !== undefined" class="component-text vip-credit">AI 额度：{{ privilege.aiCredits }}</el-text>
          <el-text class="component-text vip-expire">有效期至 {{ formatTime(privilege.expireTime) }}</el-text>
        </AppBox>
      </AppBox>
      <AppBox v-else class="vip-banner vip-none">
        <el-text class="component-text">您还不是会员，开通后可解锁更多权益</el-text>
      </AppBox>

      <AppHeading class="page-title">选择套餐</AppHeading>
      <AppBox v-loading="loading" class="product-grid">
        <AppBox v-for="p in products" :key="p.id" class="product-card">
          <AppBox class="product-name">{{ p.name }}</AppBox>
          <AppBox class="product-price">
            <el-text class="component-text currency">¥</el-text><el-text class="component-text amount">{{ p.actualPrice }}</el-text>
            <el-text class="component-text original">¥{{ p.originalPrice }}</el-text>
          </AppBox>
          <AppBox class="product-duration">{{ p.durationDays }} 天</AppBox>
          <AppBox class="product-benefits">
            <AppBox v-for="b in benefits(p)" :key="b" class="benefit">✓ {{ b }}</AppBox>
          </AppBox>
          <el-button type="primary" class="buy-btn" :loading="buyingId === p.id" @click="handleBuy(p)">
            立即购买
          </el-button>
        </AppBox>
      </AppBox>

      <AppHeading class="page-title">我的订单</AppHeading>
      <el-table v-loading="orderLoading" :data="orders" empty-text="暂无订单" size="small">
        <el-table-column prop="orderNo" label="订单号" min-width="160" />
        <el-table-column prop="productName" label="套餐" min-width="120" />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">¥{{ row.amount }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '已支付' : '未支付' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="160">
          <template #default="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
      </el-table>
    </AppBox>
  </AppBox>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'
import RecruiterNav from '@/components/recruiter/RecruiterNav.vue'
import { getProducts, createOrder, mockPay, getMyOrders, getMyPrivilege } from '@/api/pay'

const authStore = useAuthStore()
const isApplicant = computed(() => authStore.userInfo?.userType === 1)

const products = ref([])
const orders = ref([])
const privilege = ref(null)
const loading = ref(false)
const orderLoading = ref(false)
const buyingId = ref(null)

onMounted(load)

async function load() {
  loading.value = true
  const targetRole = isApplicant.value ? 1 : 2
  const [p, o, pr] = await Promise.all([
    getProducts({ targetRole }),
    getMyOrders({ page: 1, size: 10 }),
    getMyPrivilege(),
  ])
  if (p.code === 200) products.value = p.data
  if (o.code === 200) orders.value = o.data.records
  if (pr.code === 200) privilege.value = pr.data
  loading.value = false
}

function benefits(p) {
  const cfg = p.privilege || {}
  if (p.targetRole === 1) {
    return [
      `AI 额度 ${cfg.aiCredits || 0} 次`,
      cfg.templateAccess === 'all' ? '解锁全部模板' : '基础模板',
      cfg.isTopResume ? '简历置顶' : '标准展示',
    ]
  }
  return [
    `可发布职位 ${cfg.maxJobCount || 0} 个`,
    `每日查看简历 ${cfg.dailyResumeLimit || 0} 份`,
    cfg.canViewPhone ? '可查看候选人手机号' : '隐藏手机号',
  ]
}

async function handleBuy(p) {
  try {
    await ElMessageBox.confirm(`确认购买「${p.name}」¥${p.actualPrice} 吗？（模拟支付，不产生真实扣款）`, '确认下单', { type: 'warning' })
  } catch {
    return
  }
  buyingId.value = p.id
  try {
    const res = await createOrder({ productId: p.id, payType: 2 })
    if (res.code === 200) {
      const pay = await mockPay(res.data.orderNo)
      if (pay.code === 200) {
        ElMessage.success('支付成功，权益已激活')
        load()
      }
    }
  } finally {
    buyingId.value = null
  }
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
}
</script>

<style scoped>
.pay-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
}

.vip-banner {
  background: linear-gradient(135deg, #f6d365 0%, #fda085 100%);
  border-radius: 10px;
  padding: 16px 24px;
  margin-bottom: 24px;
  color: #7c4a03;
}

.vip-none {
  background: #eef1f5;
  color: var(--color-text-muted);
}

.vip-info {
  display: flex;
  align-items: center;
  gap: 20px;
  font-size: 14px;
}

.vip-badge {
  font-weight: 700;
}

.page-title {
  margin: 24px 0 16px;
  font-size: 20px;
  color: var(--color-text);
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}

.product-card {
  background: #fff;
  border-radius: 10px;
  padding: 20px;
  border: 1px solid var(--color-border);
  text-align: center;
}

.product-name {
  font-weight: 700;
  font-size: 16px;
  color: var(--color-text);
}

.product-price {
  margin: 12px 0 4px;
}

.currency {
  font-size: 16px;
  color: var(--color-danger);
}

.amount {
  font-size: 32px;
  font-weight: 700;
  color: var(--color-danger);
}

.original {
  font-size: 13px;
  color: var(--color-text-muted);
  text-decoration: line-through;
  margin-left: 6px;
}

.product-duration {
  font-size: 13px;
  color: var(--color-text-muted);
  margin-bottom: 12px;
}

.product-benefits {
  text-align: left;
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 16px;
}

.benefit {
  padding: 3px 0;
}

.buy-btn {
  width: 100%;
}
</style>
