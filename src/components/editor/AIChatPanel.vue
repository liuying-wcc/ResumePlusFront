<template>
  <section class="ai-chat" :aria-label="AI_TERMS.assistantName">
    <header class="ai-header">
      <h2 class="ai-session-title">{{ currentTitle }}</h2>
      <AIConversationDrawer :chat="chat" :has-messages="hasMessages" />
    </header>

    <div v-if="!chat.restored" class="connection" role="status" aria-live="polite">
      <StatePanel
        v-if="chat.connectionError"
        variant="error"
        :title="chat.connectionError || AI_TERMS.connectionFailedTitle"
        :description="AI_TERMS.connectionFailedDesc"
        :action-text="AI_TERMS.reconnect"
        @action="chat.refresh"
      />
      <div v-else class="connecting-skeleton">
        <ListSkeleton :rows="4" />
        <p class="connecting-text">{{ AI_TERMS.connecting }}</p>
      </div>
    </div>

    <Transition v-else name="panel-fade" mode="out-in">
      <div v-if="!hasMessages" key="centered" class="conversation is-centered">
        <div class="centered-stage">
          <div class="welcome-head">
            <h3 class="welcome-title">{{ AI_TERMS.welcomeTitle }}</h3>

            <div class="quick-actions" role="group" :aria-label="AI_TERMS.quickMenuLabel">
              <button
                v-for="action in AI_QUICK_ACTIONS"
                :key="action.key"
                type="button"
                class="quick-action-btn"
                :disabled="!!chat.disabledReason"
                @click="applyQuickAction(action)"
              >
                <el-icon class="quick-icon" aria-hidden="true">
                  <component :is="iconMap[action.icon]" />
                </el-icon>
                <span>{{ action.label }}</span>
              </button>
            </div>
          </div>

          <div class="write">
            <div v-if="hint" class="notice" role="status">
              <span>{{ hint }}</span>
              <div class="notice-actions">
                <el-button
                  v-if="overContextLimit"
                  text
                  size="small"
                  type="primary"
                  @click="chat.select(null)"
                >
                  {{ AI_TERMS.newSession }}
                </el-button>
                <el-button
                  v-else-if="canRefresh"
                  text
                  size="small"
                  :icon="Refresh"
                  @click="chat.refresh"
                >
                  {{ chat.connectionError || !chat.model ? AI_TERMS.reconnect : AI_TERMS.refresh }}
                </el-button>
              </div>
            </div>

            <AIChatInput
              ref="composer"
              centered
              :job-label="jobLabel"
              :allow-read-profile="allowReadProfile"
              :references="chat.references"
              :has-suggestions="!!chat.suggestions?.length"
              v-model:draft="draft"
              :model="chat.model"
              :usage="chat.usage"
              :models="chat.models"
              :busy="isBusyCurrent"
              :stopping="chat.stopping"
              :loading="chat.loading"
              :model-failed="chat.modelFailed"
              :disconnected="!!chat.connectionError"
              :disabled="!!chat.disabledReason"
              @update:model="chat.selectModel"
              @update:allow-read-profile="allowReadProfile = $event"
              @remove="chat.removeReference"
              @send="chat.send"
              @stop="chat.stop"
            />
          </div>
        </div>
      </div>

      <div v-else key="conversation" class="conversation">
        <AIMessageList
          :key="chat.cid || 'active'"
          :chat="chat"
          :messages="chat.messages"
          :stopping="chat.stopping"
          :visible="visible"
          :unlinked-job="unlinkedJob"
          @quote="(source, card, title) => emit('quote', source, card, title)"
          @resolve="(card, apply) => emit('resolve', card, apply)"
          @locate="emit('locate', $event)"
          @bind-job="emit('bind-job')"
        />

        <div class="write is-bottom">
          <div v-if="hint" class="notice" role="status">
            <span>{{ hint }}</span>
            <div class="notice-actions">
              <el-button
                v-if="overContextLimit"
                text
                size="small"
                type="primary"
                @click="chat.select(null)"
              >
                {{ AI_TERMS.newSession }}
              </el-button>
              <el-button
                v-else-if="canRefresh"
                text
                size="small"
                :icon="Refresh"
                @click="chat.refresh"
              >
                {{ chat.connectionError || !chat.model ? AI_TERMS.reconnect : AI_TERMS.refresh }}
              </el-button>
            </div>
          </div>

          <AIChatInput
            ref="composer"
            :job-label="jobLabel"
            :allow-read-profile="allowReadProfile"
            :references="chat.references"
            :has-suggestions="!!chat.suggestions?.length"
            v-model:draft="draft"
            :model="chat.model"
            :usage="chat.usage"
            :models="chat.models"
            :busy="isBusyCurrent"
            :stopping="chat.stopping"
            :loading="chat.loading"
            :model-failed="chat.modelFailed"
            :disconnected="!!chat.connectionError"
            :disabled="!!chat.disabledReason"
            @update:model="chat.selectModel"
            @update:allow-read-profile="allowReadProfile = $event"
            @remove="chat.removeReference"
            @send="chat.send"
            @stop="chat.stop"
          />
        </div>
      </div>
    </Transition>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, toRef } from 'vue'
import { Document, MagicStick, Refresh, Search } from '@element-plus/icons-vue'
import { AI_QUICK_ACTIONS, AI_TERMS } from '@/constants/terms'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'
import AIConversationDrawer from './ai/AIConversationDrawer.vue'
import AIMessageList from './ai/AIMessageList.vue'
import AIChatInput from './ai/AIChatInput.vue'

const iconMap = { Document, Search, MagicStick }

const props = defineProps({
  chat: { type: Object, required: true },
  visible: Boolean,
  jobLabel: { type: String, default: '' },
  unlinkedJob: Boolean,
})

const emit = defineEmits(['quote', 'resolve', 'locate', 'bind-job'])

const composer = ref()
defineExpose({ focus: () => composer.value?.focus() })

const draft = toRef(props.chat, 'draft')
const allowReadProfile = toRef(props.chat, 'allowReadProfile')
const hasMessages = computed(() => Boolean(props.chat.messages?.length))
const isBusyCurrent = computed(
  () => props.chat.busy && (!props.chat.activeCid || props.chat.activeCid === props.chat.cid),
)
const overContextLimit = computed(() => props.chat.usage?.allowed === false)
const currentTitle = computed(() => {
  if (!hasMessages.value) return AI_TERMS.newSession
  const matched = props.chat.sessions?.find((item) => item.id === props.chat.cid)
  return matched?.title?.trim() || AI_TERMS.assistantName
})
const hint = computed(() => {
  if (props.chat.drawerOpen) return ''
  if (props.chat.loading) return AI_TERMS.connecting
  if (props.chat.connectionError) return props.chat.connectionError
  return props.chat.disabledReason || props.chat.notice
})
const canRefresh = computed(
  () =>
    props.chat.disabledReason &&
    !props.chat.busy &&
    !props.chat.loading &&
    !props.chat.restoring &&
    !props.chat.counting,
)

async function applyQuickAction(action) {
  allowReadProfile.value = Boolean(action.defaultReadProfile)
  draft.value = action.prompt
  await nextTick()
  composer.value?.focus()
}
</script>

<style scoped>
.ai-chat {
  --chat-pad: var(--space-xl);
  container-type: inline-size;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--color-surface);
  color: var(--color-text);
}

.ai-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-sm);
  padding: var(--space-md) var(--chat-pad);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.ai-session-title {
  margin: 0;
  font-size: var(--font-size-card);
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.connection {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--chat-pad);
  overflow-y: auto;
}

.connecting-skeleton {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.connecting-text {
  text-align: center;
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.conversation {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.conversation.is-centered {
  overflow-y: auto;
  padding: var(--space-xl) var(--chat-pad);
}

.centered-stage {
  margin: auto 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-xl);
}

.welcome-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-lg);
}

.welcome-title {
  margin: 0;
  text-align: center;
  font-size: var(--font-size-page);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.write {
  width: 100%;
}

.write.is-bottom {
  padding: var(--space-sm) var(--chat-pad) var(--space-md);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  color: var(--color-warning);
  font-size: var(--font-size-caption);
  margin-bottom: var(--space-sm);
}

.notice-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.quick-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--space-md);
}

.quick-action-btn {
  height: var(--control-height);
  padding: 0 var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--button-radius);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--font-size-description);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast),
    color var(--duration-fast);
}

.quick-action-btn:hover:not(:disabled) {
  background: var(--color-primary-soft);
  border-color: var(--color-border-strong);
  color: var(--color-primary-hover);
}

.quick-action-btn:disabled {
  opacity: 0.55;
}

.quick-icon {
  color: var(--color-primary);
  font-size: var(--font-size-body);
}

@container (max-width: 420px) {
  .ai-chat {
    --chat-pad: var(--space-lg);
  }
  .quick-actions {
    gap: var(--space-sm);
  }
  .quick-action-btn {
    flex: 1 1 auto;
    justify-content: center;
    padding: 0 var(--space-md);
  }
}
</style>
