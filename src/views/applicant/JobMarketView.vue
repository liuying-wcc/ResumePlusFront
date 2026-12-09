<template>
  <AppBox class="job-market-page">
    <ApplicantNav />

    <AppBox class="page-body">
      <AppBox as="header" class="page-intro">
        <el-text tag="p" class="component-text eyebrow">FIND YOUR NEXT CHAPTER</el-text>
        <AppHeading as="h1" class="section-heading">好机会，值得认真遇见。</AppHeading>
        <el-text tag="p" class="component-text section-description">从一座城市、一个方向开始，找到适合你的下一站。</el-text>
      </AppBox>
      <!-- 搜索栏 -->
      <AppBox class="search-bar">
        <el-input
          v-model="query.city"
          aria-label="工作城市"
          placeholder="城市（如：北京）"
          clearable
          style="width: 180px"
          @keyup.enter="load"
        />
        <el-input
          v-model="query.keyword"
          aria-label="职位关键词"
          placeholder="搜索你感兴趣的职位"
          clearable
          style="width: 220px"
          @keyup.enter="load"
        />
        <el-button type="primary" :icon="Search" @click="load">搜索</el-button>
      </AppBox>

      <AppBox v-loading="loading" class="market-content">
        <el-empty v-if="!loading && jobs.length === 0" description="暂无招聘中的职位" />

        <AppBox v-else class="job-grid">
          <AppBox v-for="j in jobs" :key="j.id" class="job-card">
            <AppBox class="job-head">
              <el-text class="component-text job-title">{{ j.title }}</el-text>
              <el-tag size="small" type="info" effect="plain">{{ jobTypeMap[j.jobType] }}</el-tag>
            </AppBox>
            <AppBox class="job-company">{{ j.companyName }}</AppBox>
            <AppBox class="job-meta">
              <el-text class="component-text salary">{{ j.salaryRange || '面议' }}</el-text>
              <el-text class="component-text" v-if="j.city">{{ j.city }}</el-text>
            </AppBox>
            <AppBox class="job-tags">
              <el-tag v-if="j.experienceYear" size="small" effect="plain">{{
                j.experienceYear
              }}</el-tag>
              <el-tag v-if="j.educationLevel" size="small" effect="plain">{{
                j.educationLevel
              }}</el-tag>
            </AppBox>
            <el-button type="primary" size="small" class="apply-btn" @click="openApply(j)">
              立即投递
            </el-button>
          </AppBox>
        </AppBox>

        <AppBox v-if="total > pageSize" class="pagination-wrap">
          <el-pagination
            v-model:current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="prev, pager, next"
            @current-change="load"
          />
        </AppBox>
      </AppBox>
    </AppBox>

    <!-- 投递弹窗：选简历 -->
    <el-dialog v-model="applyVisible" title="投递简历" width="min(420px, 92vw)">
      <el-text tag="p" class="component-text apply-job">职位：{{ currentJob?.title }} · {{ currentJob?.companyName }}</el-text>
      <el-form label-width="80px">
        <el-form-item label="选择简历">
          <el-select v-model="selectedResumeId" placeholder="选择要投递的简历" style="width: 100%">
            <el-option v-for="r in resumes" :key="r.id" :label="r.title" :value="r.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <el-empty v-if="!resumes.length" description="暂无简历，请先创建简历" :image-size="60">
        <el-button type="primary" @click="$router.push('/applicant/resumes')">去创建简历</el-button>
      </el-empty>
      <template #footer>
        <el-button @click="applyVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!selectedResumeId"
          :loading="applying"
          @click="handleApply"
        >
          确认投递
        </el-button>
      </template>
    </el-dialog>
  </AppBox>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'
import { getPublicJobs } from '@/api/job'
import { getResumes } from '@/api/resume'
import { apply } from '@/api/application'

const jobTypeMap = { 1: '校招', 2: '社招', 3: '实习', 4: '兼职', 5: '海外' }

const jobs = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(12)
const loading = ref(false)
const query = reactive({ city: '', keyword: '' })

// 投递弹窗
const applyVisible = ref(false)
const applying = ref(false)
const currentJob = ref(null)
const resumes = ref([])
const selectedResumeId = ref(null)

onMounted(load)

async function load() {
  loading.value = true
  try {
    const res = await getPublicJobs({
      page: page.value,
      size: pageSize.value,
      city: query.city || undefined,
      keyword: query.keyword || undefined,
    })
    if (res.code === 200) {
      jobs.value = res.data.records
      total.value = res.data.total
    }
  } finally {
    loading.value = false
  }
}

async function openApply(job) {
  currentJob.value = job
  selectedResumeId.value = null
  const res = await getResumes({ page: 1, size: 50 })
  resumes.value = res.code === 200 ? res.data.records : []
  applyVisible.value = true
}

async function handleApply() {
  applying.value = true
  try {
    const res = await apply({ jobId: currentJob.value.id, resumeId: selectedResumeId.value })
    if (res.code === 200) {
      ElMessage.success('投递成功')
      applyVisible.value = false
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    applying.value = false
  }
}
</script>

<style scoped>
.job-market-page {
  min-height: 100vh;
  background: var(--color-background);
}

.page-body {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 28px;
  padding: 20px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.job-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.job-card {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  border: 1px solid var(--color-border);
  transition: box-shadow 0.2s;
}

.job-card:hover {
  box-shadow: var(--shadow-raised);
  border-color: var(--color-border-strong);
}

.job-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.job-title {
  flex: 1;
  min-width: 0;
  margin-right: 8px;
  font-weight: 600;
  font-size: 16px;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.job-company {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 8px;
}

.job-meta {
  display: flex;
  gap: 12px;
  font-size: 13px;
  color: var(--color-text-muted);
  margin-bottom: 8px;
}

.salary {
  color: var(--color-accent);
  font-weight: 600;
}

.job-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
}

.apply-btn {
  width: 100%;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

.apply-job {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--color-text-secondary);
}
</style>
