<template>
  <div class="resume-list-page">
    <ApplicantNav />
    <main class="workspace-shell">
      <section class="studio-banner" aria-label="创建简历">
        <div class="banner-copy">
          <span class="banner-kicker">一份简历，无限可能</span>
          <h1>让每一段经历，<br />都有被看见的力量。</h1>
          <p>选择适合你的模板，用清晰的表达，呈现独特的自己。</p>
          <el-button class="create-resume-btn" size="large" :icon="Plus" @click="openCreateDialog"
            >开始制作简历</el-button
          >
        </div>
        <div class="banner-art" aria-hidden="true">
          <span class="banner-ring" />
          <div class="banner-sheet sheet-shadow" />
          <div class="banner-sheet">
            <span class="sheet-caption">RESUME / 我的简历</span>
            <span class="sheet-name">每一页，都是新的开始。</span>
            <div class="sheet-rule" />
            <span class="sheet-section">个人优势</span>
            <i /><i /><i />
            <span class="sheet-section">经历与成长</span>
            <i /><i /><i />
            <span class="sheet-bottom">YOUR STORY MATTERS.</span>
          </div>
          <span class="banner-seal">下一站<br /><b>更好的你</b></span>
        </div>
      </section>

      <div class="workspace-layout">
        <section class="resume-main" aria-labelledby="resume-library-title">
          <div class="library-heading">
            <div>
              <h2 id="resume-library-title">
                我的简历 <span>{{ store.total }}</span>
              </h2>
              <p>为不同的机会，准备不同的表达。</p>
            </div>
            <el-button :icon="Plus" @click="openCreateDialog">新建简历</el-button>
          </div>
          <div
            v-loading="store.loading"
            class="content-area"
            aria-live="polite"
            :aria-busy="store.loading"
          >
            <div v-if="!store.loading && store.list.length === 0" class="studio-empty">
              <span class="empty-document"
                ><el-icon><Document /></el-icon
              ></span>
              <h3>你的故事，值得一个好的开场</h3>
              <p>从喜欢的模板开始，创建你的第一份简历。</p>
              <el-button type="primary" :icon="Plus" @click="openCreateDialog"
                >创建第一份简历</el-button
              >
              <span class="empty-note">选择模板 → 填写经历 → 诊断优化 → 投递职位</span>
            </div>
            <div v-else class="resume-grid">
              <article v-for="(r, index) in store.list" :key="r.id" class="resume-card">
                <div class="card-top">
                  <button
                    class="template-preview"
                    :aria-label="'编辑简历：' + r.title"
                    @click="goEdit(r.id)"
                  >
                    <span class="mini-paper" aria-hidden="true">
                      <span class="mini-number">0{{ index + 1 }}</span>
                      <span class="mini-title">{{ r.title }}</span>
                      <span class="mini-rule" />
                      <i /><i /><i /><b /><i /><i /><i />
                    </span>
                    <span class="preview-caption"
                      >版式示意 · 点击编辑 <el-icon><Right /></el-icon
                    ></span>
                  </button>
                  <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, r)">
                    <el-button
                      text
                      class="card-more-btn"
                      :icon="MoreFilled"
                      :aria-label="'更多操作：' + r.title"
                    />
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="top">{{
                          r.isTop ? '取消置顶' : '置顶'
                        }}</el-dropdown-item>
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="duplicate">复制</el-dropdown-item>
                        <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
                <div class="card-body">
                  <h3 class="card-title">
                    <button @click="goEdit(r.id)">{{ r.title }}</button>
                  </h3>
                  <div class="card-meta">
                    <el-tag v-if="r.isTop" size="small" type="warning">已置顶</el-tag>
                    <el-tag size="small" effect="plain">{{ r.templateName || '未选模板' }}</el-tag>
                    <span v-if="r.targetJob" class="target-job">{{ r.targetJob }}</span>
                  </div>
                </div>
                <div class="card-footer">
                  <el-icon><Clock /></el-icon><span>更新于 {{ formatTime(r.updateTime) }}</span>
                </div>
              </article>
            </div>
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
        </section>
      </div>
      <footer class="workspace-footer">
        <span>ResumePlus · 为每一个新的开始</span><span>YOUR STORY. YOUR NEXT STEP.</span>
      </footer>
    </main>

    <!-- 新建简历弹窗 -->
    <el-dialog
      v-model="createDialogVisible"
      title="新建简历"
      width="min(580px, 92vw)"
      destroy-on-close
    >
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="80px">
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
            <button
              v-for="t in templates"
              :key="t.id"
              class="template-option"
              type="button"
              :disabled="isTemplateLocked(t)"
              :aria-pressed="createForm.templateId === t.id"
              :class="{ active: createForm.templateId === t.id, locked: isTemplateLocked(t) }"
              @click="!isTemplateLocked(t) && (createForm.templateId = t.id)"
            >
              <div class="template-thumb">
                <img v-if="t.thumbnail" :src="t.thumbnail" :alt="t.name" />
                <span v-else class="thumb-placeholder">{{ t.name.slice(0, 1) }}</span>
                <el-tag v-if="t.isPremium" class="premium-tag" size="small" type="warning"
                  >VIP</el-tag
                >
                <span v-if="isTemplateLocked(t)" class="locked-mask"
                  ><el-icon><Lock /></el-icon><span class="sr-only">会员专享</span></span
                >
              </div>
              <div class="template-name">{{ t.name }}</div>
              <div v-if="t.category" class="template-cat">{{ t.category }}</div>
            </button>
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
import {
  Plus,
  MoreFilled,
  Document,
  Clock,
  Right,
  Lock,
} from '@element-plus/icons-vue'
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
    await ElMessageBox.confirm(`确定删除「${resume.title}」吗？删除后不可恢复。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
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
  background: var(--color-background);
}
.workspace-shell {
  width: 100%;
  padding: 20px clamp(16px, 2vw, 32px) 24px;
  margin: auto;
}
.studio-banner {
  position: relative;
  display: flex;
  min-height: 284px;
  padding: 36px 40px;
  border-radius: var(--radius-lg);
  background: var(--pine-900);
  color: #fff;
  overflow: hidden;
}
.banner-copy {
  position: relative;
  z-index: 1;
}
.banner-kicker {
  color: #cedece;
  font-size: 12px;
  letter-spacing: 0.12em;
}
.banner-copy h1 {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: clamp(26px, 2.5vw, 38px);
  line-height: 1.4;
  font-weight: 400;
  letter-spacing: 0.02em;
}
.banner-copy p {
  margin-top: 12px;
  color: #cedece;
  font-size: 13px;
}
.create-resume-btn {
  margin-top: 24px;
  background: #e7ecd7;
  border-color: #e7ecd7;
  color: var(--pine-900);
  font-weight: 600;
}
.create-resume-btn:hover {
  background: #fffef1;
  border-color: #fffef1;
  color: var(--pine-900);
}
.banner-art {
  position: absolute;
  width: 350px;
  height: 100%;
  right: 7%;
  top: 0;
  pointer-events: none;
}
.banner-ring {
  position: absolute;
  width: 370px;
  height: 370px;
  top: 20px;
  left: 10px;
  border-radius: 50%;
  border: 1px solid #ffffff20;
}
.banner-ring::after {
  content: '';
  position: absolute;
  inset: 30px;
  border: 1px solid #ffffff15;
  border-radius: inherit;
}
.banner-sheet {
  position: absolute;
  display: flex;
  flex-direction: column;
  width: 206px;
  height: 280px;
  top: 46px;
  left: 66px;
  padding: 24px;
  background: #fffef5;
  color: var(--pine-900);
  transform: rotate(9deg);
  box-shadow: 0 8px 24px #0002;
  border-radius: 3px;
}
.sheet-shadow {
  background: #91a88d;
  left: 30px;
  top: 48px;
  transform: rotate(-9deg);
}
.sheet-caption {
  font-size: 7px;
  letter-spacing: 1px;
}
.sheet-name {
  margin-top: 16px;
  font-size: 12px;
  font-weight: 600;
}
.sheet-rule {
  height: 2px;
  background: var(--pine-900);
  margin: 12px 0;
}
.sheet-section {
  font-size: 8px;
  font-weight: 600;
  margin: 9px 0;
}
.banner-sheet i {
  display: block;
  height: 3px;
  background: #e0e5d7;
  margin-bottom: 5px;
  width: 100%;
}
.banner-sheet i:nth-of-type(3n) {
  width: 72%;
}
.sheet-bottom {
  margin-top: auto;
  font-size: 6px;
  letter-spacing: 1px;
}
.banner-seal {
  position: absolute;
  top: 46px;
  right: 0;
  display: grid;
  align-content: center;
  text-align: center;
  width: 83px;
  height: 83px;
  border-radius: 50%;
  background: #e2b596;
  color: var(--pine-900);
  transform: rotate(12deg);
  font-size: 11px;
  border: 5px solid #d5a789;
}
.banner-seal b {
  font-size: 13px;
  font-weight: 500;
}
.workspace-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 32px;
  margin-top: 36px;
}
.resume-main {
  min-width: 0;
}
.library-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}
.library-heading h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 21px;
  font-weight: 600;
}
.library-heading h2 span {
  display: inline-grid;
  place-items: center;
  min-width: 25px;
  height: 24px;
  padding: 0 7px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  border-radius: 6px;
  font-size: 12px;
}
.library-heading p {
  color: var(--color-text-secondary);
  margin-top: 3px;
  font-size: 12px;
}
.content-area {
  min-height: 300px;
}
.resume-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 20px;
}
.resume-card {
  border: 1px solid var(--color-border);
  background: var(--card-bg);
  border-radius: var(--card-radius);
  overflow: hidden;
  transition:
    box-shadow var(--duration-fast),
    border-color var(--duration-fast);
}
.resume-card:hover,
.resume-card:focus-within {
  box-shadow: var(--shadow-raised);
  border-color: var(--color-border-strong);
}
.card-top {
  position: relative;
}
.template-preview {
  position: relative;
  width: 100%;
  height: 194px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 22px;
  border: 0;
  overflow: hidden;
  background: #eaf0e7;
}
.resume-card:nth-child(3n + 2) .template-preview {
  background: #f1eae0;
}
.resume-card:nth-child(3n) .template-preview {
  background: #e8eeef;
}
.mini-paper {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 134px;
  height: 190px;
  background: #fffefa;
  padding: 20px 16px;
  box-shadow: 0 4px 12px #183d3610;
  text-align: left;
  transition: transform var(--duration-fast);
}
.template-preview:hover .mini-paper {
  transform: translateY(-4px);
}
.mini-number {
  position: absolute;
  right: 14px;
  top: 12px;
  font-size: 8px;
  color: var(--color-accent);
}
.mini-title {
  display: block;
  font-size: 10px;
  font-weight: 600;
  color: var(--color-primary);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  margin-top: 8px;
}
.mini-rule {
  height: 2px;
  background: var(--color-primary);
  margin: 4px 0;
}
.mini-paper i {
  height: 3px;
  background: var(--color-border);
}
.mini-paper i:nth-of-type(3n) {
  width: 70%;
}
.mini-paper b {
  margin-top: 8px;
  height: 4px;
  width: 40%;
  background: var(--color-primary-soft);
}
.preview-caption {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 8px;
  background: #ffffffed;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 10px;
}
.card-top > .el-dropdown {
  position: absolute;
  right: 8px;
  top: 8px;
}
.card-more-btn {
  width: 40px;
  height: 40px;
  background: #ffffffd9;
}
.card-body {
  padding: 18px 18px 14px;
}
.card-title {
  font-size: 15px;
  font-weight: 600;
}
.card-title button {
  text-align: left;
  color: inherit;
  font-weight: inherit;
  border: 0;
  background: none;
  padding: 0;
  overflow-wrap: anywhere;
}
.card-title button:hover {
  color: var(--color-primary);
  text-decoration: underline;
}
.card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.target-job {
  color: var(--color-text-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.card-footer {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 18px;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 11px;
}
.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}
.workspace-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 48px;
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
  font-size: 10px;
  color: var(--color-text-muted);
}
.workspace-footer span:last-child {
  letter-spacing: 0.12em;
}
.studio-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 52px 20px;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  background: #ffffff80;
}
.empty-document {
  display: grid;
  place-items: center;
  width: 68px;
  height: 76px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  border-radius: 12px;
  color: var(--color-primary);
  font-size: 30px;
  transform: rotate(-6deg);
  margin-bottom: 24px;
  box-shadow: 5px 5px 0 var(--color-primary-soft);
}
.studio-empty h3 {
  font-size: 19px;
  font-weight: 500;
}
.studio-empty p {
  margin: 10px 0 24px;
  font-size: 13px;
  color: var(--color-text-secondary);
}
.empty-note {
  color: var(--color-text-muted);
  font-size: 11px;
  margin-top: 20px;
}
.template-option {
  font: inherit;
  text-align: left;
  background: var(--color-surface);
}
.template-option:disabled {
  cursor: not-allowed;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 1050px) {
  .workspace-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .banner-art {
    right: 3%;
    transform: scale(0.9);
    transform-origin: right bottom;
  }
  .banner-copy p {
    max-width: 300px;
  }
}
@media (max-width: 900px) {
  .workspace-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .banner-art {
    right: 0;
    opacity: 0.75;
  }
  .banner-copy {
    max-width: 65%;
  }
  .banner-copy p {
    max-width: 260px;
  }
}
@media (max-width: 600px) {
  .workspace-shell {
    padding-top: 28px;
  }
  .studio-banner {
    min-height: 280px;
    padding: 28px 24px;
  }
  .banner-copy {
    max-width: 100%;
  }
  .banner-copy h1 {
    font-size: 28px;
  }
  .banner-copy p {
    max-width: 225px;
  }
  .banner-art {
    right: -160px;
    opacity: 0.17;
  }
  .workspace-layout {
    margin-top: 28px;
  }
  .resume-grid {
    gap: 14px;
  }
  .card-body {
    padding: 14px 12px;
  }
  .card-footer {
    padding: 10px 12px;
    font-size: 10px;
  }
  .library-heading p {
    max-width: 180px;
  }
  .template-picker {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 420px) {
  .resume-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
/* ---------- 模板选择 ---------- */
.template-picker {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  min-height: 120px;
}

.template-option {
  border: 2px solid var(--color-border);
  border-radius: 8px;
  padding: 8px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.template-option.active {
  border-color: var(--color-primary);
}

.template-option.locked {
  cursor: not-allowed;
  opacity: 0.65;
}

.template-option.locked:hover {
  border-color: var(--color-border);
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
  background: var(--color-background);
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
  color: var(--color-text-muted);
}

.premium-tag {
  position: absolute;
  top: 4px;
  right: 4px;
}

.template-name {
  margin-top: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-cat {
  margin-top: 2px;
  font-size: 11px;
  color: var(--color-text-muted);
  text-align: center;
}

@media (max-width: 600px) {
  .template-picker {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
  }
  .template-option {
    min-width: 0;
  }
}
</style>
