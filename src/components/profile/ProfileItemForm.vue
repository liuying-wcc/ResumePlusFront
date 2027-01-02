<template>
  <div class="item-form-wrap" :class="{ 'is-inline': inline }">
    <el-form
      ref="formRef"
      :model="draft"
      :rules="rules"
      label-position="top"
      class="profile-item-form"
      @submit.prevent
    >
      <!-- 个人总结 -->
      <template v-if="category === 'summary'">
        <el-form-item label="个人总结正文" prop="content">
          <CompactRichInput
            v-model="draft.content"
            placeholder="用一段独立的正文描述一项个人特点或做事方式…"
          />
        </el-form-item>
      </template>

      <!-- 教育经历（共用字段组件） -->
      <EducationFields
        v-else-if="category === 'education'"
        :item="draft"
        :degree-options="degreeOptions"
        :study-type-options="studyTypeOptions"
        @patch="applyPatch"
      />

      <!-- 工作经历 / 实习经历（共用字段组件） -->
      <ExperienceFields
        v-else-if="category === 'work' || category === 'intern'"
        :item="draft"
        :is-intern="category === 'intern'"
        @patch="applyPatch"
      />

      <!-- 项目经历（共用字段组件） -->
      <ProjectFields
        v-else-if="category === 'project'"
        :item="draft"
        @patch="applyPatch"
      />

      <!-- 专业技能 -->
      <template v-else-if="category === 'skills'">
        <el-form-item label="分组名称（选填，正文无需重复填写名称，写入正式简历时会自动拼接）" prop="name">
          <el-input v-model="draft.name" placeholder="例如：后端开发与存储" clearable />
        </el-form-item>
        <el-form-item label="技能正文" prop="content">
          <CompactRichInput
            v-model="draft.content"
            placeholder="填写该方向掌握的核心技能与熟练程度…"
          />
        </el-form-item>
      </template>

      <!-- 荣誉与证书（1–2 行轻量纯文本，无重型富文本工具栏） -->
      <template v-else-if="category === 'honors'">
        <el-form-item label="荣誉与证书内容" prop="content">
          <el-input
            :model-value="honorText"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 2 }"
            resize="none"
            maxlength="200"
            placeholder="例如：全国大学生数学建模竞赛二等奖（2024.11）"
            @update:model-value="handleHonorInput"
          />
        </el-form-item>
      </template>

      <!-- 开源贡献（共用字段组件） -->
      <OpensourceFields
        v-else-if="category === 'opensource'"
        :item="draft"
        @patch="applyPatch"
      />
    </el-form>

    <div class="form-footer">
      <el-button :disabled="saving" @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :loading="saving"
        :disabled="saving || !machine.canSave.value"
        @click="handleSubmit"
      >
        {{ saveButtonText }}
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import CompactRichInput from '@/components/common/CompactRichInput.vue'
import EducationFields from '@/components/resume-fields/EducationFields.vue'
import ExperienceFields from '@/components/resume-fields/ExperienceFields.vue'
import ProjectFields from '@/components/resume-fields/ProjectFields.vue'
import OpensourceFields from '@/components/resume-fields/OpensourceFields.vue'
import { stripHtml } from '@/constants/profileCategories'
import { wrapPlainAsHtml } from '@/models/resume'
import { useFormEditMachine } from '@/composables/useFormEditMachine'
import {
  buildProfilePayloadData,
  createEmptyProfileDraft,
  fillProfileDraft,
} from '@/models/profileItem'

const props = defineProps({
  category: { type: String, required: true },
  item: { type: Object, default: null },
  degreeOptions: { type: Array, default: () => [] },
  studyTypeOptions: { type: Array, default: () => [] },
  saving: { type: Boolean, default: false },
  inline: { type: Boolean, default: false },
})

const emit = defineEmits(['save', 'cancel', 'dirty-change'])

const formRef = ref(null)
const draft = reactive(createEmptyProfileDraft())
const honorText = ref('')

const machine = useFormEditMachine({
  getSnapshot: () => buildProfilePayloadData(props.category, draft),
  requireEditToggle: false,
})

function hydrate() {
  fillProfileDraft(draft, props.item)
  honorText.value = stripHtml(draft.content)
  machine.syncBaseline({ hasContent: Boolean(props.item?.id) })
}

function handleHonorInput(val) {
  honorText.value = val
  draft.content = wrapPlainAsHtml(val)
}

watch(
  () => [props.category, props.item],
  () => hydrate(),
  { immediate: true, deep: true },
)

watch(
  () => machine.isDirty.value,
  (dirty) => {
    emit('dirty-change', dirty)
  },
  { immediate: true },
)

const richRequired = (msg) => ({
  validator: (_rule, val, cb) => (stripHtml(val) ? cb() : cb(new Error(msg))),
  trigger: 'blur',
})

const rules = computed(() => {
  switch (props.category) {
    case 'summary':
      return { content: [richRequired('请填写个人总结正文')] }
    case 'education':
      return {
        school: [{ required: true, message: '请填写学校名称', trigger: 'blur' }],
        major: [{ required: true, message: '请填写专业名称', trigger: 'blur' }],
      }
    case 'work':
    case 'intern':
      return {
        company: [{ required: true, message: '请填写公司名称', trigger: 'blur' }],
        role: [{ required: true, message: '请填写职位名称', trigger: 'blur' }],
      }
    case 'project':
      return {
        name: [{ required: true, message: '请填写项目名称', trigger: 'blur' }],
      }
    case 'skills':
      return { content: [richRequired('请填写专业技能正文')] }
    case 'honors':
      return { content: [richRequired('请填写荣誉与证书内容')] }
    case 'opensource':
      return {
        projectName: [{ required: true, message: '请填写项目名称', trigger: 'blur' }],
        description: [richRequired('请填写贡献描述')],
      }
    default:
      return {}
  }
})

const saveButtonText = computed(() => (props.category === 'project' ? '保存项目' : '保存'))

function applyPatch(patch) {
  Object.assign(draft, patch)
}

async function handleSubmit() {
  if (props.saving || !machine.canSave.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  emit('save', {
    id: props.item?.id || null,
    category: props.category,
    data: buildProfilePayloadData(props.category, draft),
  })
}
</script>

<style scoped>
.item-form-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.item-form-wrap.is-inline {
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-background);
}

.profile-item-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.profile-item-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-md);
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

.form-footer .el-button {
  margin-left: 0;
}
</style>
