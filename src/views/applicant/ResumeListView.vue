<template>
  <div class="resume-list-page">
    <ApplicantNav />
    <!-- 顶部：标题 + 新建按钮 -->
    <div class="page-header">
      <div>
        <h2 class="page-title">简历仓库</h2>
        <p class="page-subtitle">选择模板开始制作你的专属简历</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="openCreateDialog">
        新建简历
      </el-button>
    </div>

    <div v-loading="store.loading" class="content-area">
      <!-- 空状态 -->
      <el-empty v-if="!store.loading && store.list.length === 0" description="还没有简历，点击右上角「新建简历」开始创建">
        <el-button type="primary" @click="openCreateDialog">新建第一份简历</el-button>
      </el-empty>

      <!-- 卡片网格 -->
      <div v-else class="resume-grid">
        <div
          v-for="r in store.list"
          :key="r.id"
          class="resume-card"
          @click="goEdit(r.id)"
        >
          <div class="card-top">
            <div class="template-preview">
              <span class="preview-icon">📄</span>
            </div>
            <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, r)">
              <el-button text class="card-more-btn" :icon="MoreFilled" @click.stop />
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="top">{{ r.isTop ? '取消置顶' : '置顶' }}</el-dropdown-item>
                  <el-dropdown-item command="edit">编辑</el-dropdown-item>
                  <el-dropdown-item command="duplicate">复制</el-dropdown-item>
                  <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>

          <div class="card-body">
            <h3 class="card-title">{{ r.title }}</h3>
            <div class="card-meta">
              <el-tag v-if="r.isTop" size="small" type="warning" effect="dark">置顶</el-tag>
              <el-tag size="small" effect="plain">{{ r.templateName || '未选模板' }}</el-tag>
              <span v-if="r.targetJob" class="target-job">{{ r.targetJob }}</span>
            </div>
          </div>

          <div class="card-footer">
            <span class="update-time">更新于 {{ formatTime(r.updateTime) }}</span>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="store.total > store.pageSize" class="pagination-wrap">
        <el-pagination
          v-model:current-page="store.page"
          :page-size="store.pageSize"
          :total="store.total"
          layout="prev, pager, next"
          @current-change="store.fetchResumes()"
        />
      </div>
    </div>

    <!-- 新建简历弹窗 -->
    <el-dialog v-model="createDialogVisible" title="新建简历" width="min(580px, 92vw)" destroy-on-close>
      <el-form
        ref="createFormRef"
        :model="createForm"
        :rules="createRules"
        label-width="80px"
      >
        <el-form-item label="简历名称" prop="title">
          <el-input
            v-model="createForm.title"
            placeholder="例如：Java开发工程师-张三"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="选择模板" prop="templateId">
          <div v-loading="templateLoading" class="template-picker">
            <div
              v-for="t in templates"
              :key="t.id"
              class="template-option"
              :class="{ active: createForm.templateId === t.id, locked: isTemplateLocked(t) }"
              @click="!isTemplateLocked(t) && (createForm.templateId = t.id)"
            >
              <div class="template-thumb">
                <img v-if="t.thumbnail" :src="t.thumbnail" :alt="t.name" />
                <span v-else class="thumb-placeholder">{{ t.name.slice(0, 1) }}</span>
                <el-tag v-if="t.isPremium" class="premium-tag" size="small" type="warning">VIP</el-tag>
                <span v-if="isTemplateLocked(t)" class="locked-mask">🔒</span>
              </div>
              <div class="template-name">{{ t.name }}</div>
              <div v-if="t.category" class="template-cat">{{ t.category }}</div>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, MoreFilled } from '@element-plus/icons-vue'
import { useResumeStore } from '@/stores/resume'
import { useAuthStore } from '@/stores/auth'
import { getTemplates } from '@/api/template'
import { getMyPrivilege } from '@/api/pay'
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'

const router = useRouter()
const store = useResumeStore()
const authStore = useAuthStore()

// ==================== 列表 ====================

onMounted(() => {
  store.fetchResumes()
})

/** 编辑入口 → 进入编辑器 */
function goEdit(id) {
  router.push(`/applicant/resumes/${id}`)
}

function formatTime(t) {
  if (!t) return '-'
  return String(t).replace('T', ' ').slice(0, 16)
}

async function handleCommand(cmd, resume) {
  if (cmd === 'edit') {
    goEdit(resume.id)
  } else if (cmd === 'top') {
    const nextTop = !resume.isTop
    try {
      await store.topResume(resume.id, nextTop)
      ElMessage.success(nextTop ? '已置顶' : '已取消置顶')
      store.fetchResumes()
    } catch {
      /* 拦截器已提示（如非会员置顶被拒） */
    }
  } else if (cmd === 'duplicate') {
    const newId = await store.copyResume(resume.id)
    if (newId) {
      ElMessage.success('复制成功')
      store.fetchResumes()
    }
  } else if (cmd === 'delete') {
    await handleDelete(resume)
  }
}

async function handleDelete(resume) {
  try {
    await ElMessageBox.confirm(
      `确定删除「${resume.title}」吗？删除后不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
  } catch {
    return // 用户取消
  }
  await store.removeResume(resume.id)
  ElMessage.success('删除成功')
  store.fetchResumes()
}

// ==================== 新建简历 ====================

const createDialogVisible = ref(false)
const creating = ref(false)
const createFormRef = ref(null)
const templates = ref([])
const templateLoading = ref(false)
const canUseAllTemplates = ref(false)

/** VIP 且解锁全部模板才可用 premium 模板 */
function isTemplateLocked(t) {
  return !!t.isPremium && !canUseAllTemplates.value
}

async function loadPrivilege() {
  try {
    const res = await getMyPrivilege()
    if (res.code === 200) {
      canUseAllTemplates.value = !!res.data?.isVip && res.data?.templateAccess === 'all'
    }
  } catch {
    /* 拦截器已提示 */
  }
}

const createForm = reactive({
  title: '',
  templateId: null,
})

const createRules = {
  title: [{ required: true, message: '请输入简历名称', trigger: 'blur' }],
  templateId: [{ required: true, message: '请选择模板', trigger: 'change' }],
}

async function loadTemplates() {
  templateLoading.value = true
  try {
    const res = await getTemplates()
    if (res.code === 200) {
      templates.value = res.data
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    templateLoading.value = false
  }
}

function openCreateDialog() {
  const userName = authStore.userInfo?.userName
  createForm.title = userName ? `${userName}的简历` : ''
  const first = templates.value.find((t) => !isTemplateLocked(t))
  createForm.templateId = first?.id ?? null
  createDialogVisible.value = true
}

async function handleCreate() {
  const valid = await createFormRef.value?.validate().catch(() => false)
  if (!valid) return

  creating.value = true
  try {
    const id = await store.addResume({
      title: createForm.title,
      templateId: createForm.templateId,
    })
    if (id) {
      ElMessage.success('创建成功')
      createDialogVisible.value = false
      store.fetchResumes()
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    creating.value = false
  }
}

// 打开弹窗前加载模板（进页面也提前拉一次，保证弹窗秒开）
loadTemplates()
loadPrivilege()
</script>

<style scoped>
.resume-list-page {
  min-height: 100vh;
  background: #f5f7fa;
  box-sizing: border-box;
}

.resume-list-page .page-header {
  max-width: 1080px;
  margin: 0 auto;
  padding: 32px 40px 0;
}

.resume-list-page .content-area {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 40px 32px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
}

.page-title {
  margin: 0;
  font-size: 26px;
  color: #303133;
}

.page-subtitle {
  margin: 6px 0 0;
  font-size: 14px;
  color: #909399;
}

.content-area {
  min-height: 300px;
}

/* ---------- 卡片网格 ---------- */
.resume-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
}

.resume-card {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;
  border: 1px solid #ebeef5;
}

.resume-card:hover {
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.template-preview {
  width: 100%;
  height: 90px;
  border-radius: 8px;
  background: linear-gradient(135deg, #f0f2f5 0%, #e6e9ef 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 12px;
}

.preview-icon {
  font-size: 36px;
}

.card-more-btn {
  margin-left: 8px;
}

.card-body {
  margin-bottom: 10px;
}

.card-title {
  margin: 0 0 8px;
  font-size: 16px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.target-job {
  font-size: 12px;
  color: #909399;
}

.card-footer {
  padding-top: 10px;
  border-top: 1px solid #f0f2f5;
}

.update-time {
  font-size: 12px;
  color: #c0c4cc;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

/* ---------- 模板选择 ---------- */
.template-picker {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  min-height: 120px;
}

.template-option {
  border: 2px solid #ebeef5;
  border-radius: 8px;
  padding: 8px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.template-option.active {
  border-color: #409eff;
}

.template-option.locked {
  cursor: not-allowed;
  opacity: 0.65;
}

.template-option.locked:hover {
  border-color: #ebeef5;
}

.locked-mask {
  position: absolute;
  top: 4px;
  left: 4px;
  font-size: 14px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 4px;
  padding: 0 5px;
}

.template-thumb {
  position: relative;
  height: 90px;
  border-radius: 6px;
  background: #f5f7fa;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}

.template-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-placeholder {
  font-size: 30px;
  color: #a8abb2;
}

.premium-tag {
  position: absolute;
  top: 4px;
  right: 4px;
}

.template-name {
  margin-top: 8px;
  font-size: 13px;
  color: #606266;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-cat {
  margin-top: 2px;
  font-size: 11px;
  color: #a8abb2;
  text-align: center;
}
</style>
