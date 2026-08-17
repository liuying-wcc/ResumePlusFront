<template>
  <el-form label-position="top" class="module-form">
    <el-form-item label="姓名">
      <el-input v-model="m.name" placeholder="张三" />
    </el-form-item>
    <el-form-item label="求职意向">
      <KeywordInput v-model="m.title" :suggestions="KW.position" placeholder="Java 开发工程师" />
    </el-form-item>

    <el-divider content-position="left">求职意向详情</el-divider>
    <el-form-item label="当前状态">
      <el-select v-model="intent.status" placeholder="选择当前状态" style="width: 100%">
        <el-option v-for="s in statusOptions" :key="s" :label="s" :value="s" />
      </el-select>
    </el-form-item>
    <el-form-item label="意向城市">
      <el-input v-model="intent.city" placeholder="北京 / 上海 / 远程..." />
    </el-form-item>
    <el-form-item label="期望职位">
      <KeywordInput v-model="intent.position" :suggestions="KW.position" placeholder="Java 开发工程师" />
    </el-form-item>
    <el-form-item label="期望薪资">
      <el-input v-model="intent.salary" placeholder="15k-25k / 面议" />
    </el-form-item>

    <el-form-item label="手机号">
      <el-input v-model="m.phone" placeholder="13800138000" />
    </el-form-item>
    <el-form-item label="邮箱">
      <el-input v-model="m.email" placeholder="zhangsan@example.com" />
    </el-form-item>
    <el-form-item label="所在城市">
      <el-input v-model="m.location" placeholder="北京 / 上海 / 广州..." />
    </el-form-item>
    <el-form-item label="个人简介">
      <KeywordInput
        v-model="m.summary"
        :suggestions="KW.summary"
        type="textarea"
        :rows="4"
        placeholder="一句话介绍你的核心优势，例如：5 年后端开发经验，擅长高并发系统设计与性能优化"
      />
    </el-form-item>
  </el-form>
</template>

<script setup>
import { computed } from 'vue'
import { useEditorStore } from '@/stores/editor'
import KeywordInput from '@/components/editor/KeywordInput.vue'
import { KEYWORD_LIB as KW } from '@/constants/keywords'

const store = useEditorStore()

// 求职意向嵌套对象：读取时确保存在，方便 v-model 直接绑定
const m = computed(() => store.modules['1'] || {})
const intent = computed(() => {
  const mod = store.modules['1'] || {}
  if (!mod.intent) mod.intent = { status: '', city: '', position: '', salary: '' }
  return mod.intent
})

const statusOptions = ['离职-随时到岗', '在职-月内到岗', '在职-考虑机会', '在校生']
</script>

<style scoped>
.module-form {
  padding-top: 4px;
}
</style>
