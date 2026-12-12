<script setup lang="ts">
import { Button as VanButton, Dialog as VanDialog, Field as VanField, Icon as VanIcon, Loading as VanLoading, Tag as VanTag } from 'vant'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { errorMessage } from '../api/http'
import { talkingApi, type TalkingChat } from '../api/talking'
import TalkingSettingsButton from '../components/TalkingSettingsButton.vue'
import { useTalkingStore } from '../stores/talking'
import { talkingDate, talkingLanguageName } from '../utils/talking'

const settings = useTalkingStore()
const router = useRouter()
const chats = ref<TalkingChat[]>([])
const loading = ref(false)
const hasMore = ref(false)
const error = ref('')
const showCreate = ref(false)
const topic = ref('')
const createError = ref('')
let page = 0
let present = true

async function loadMore(reset = false) {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const nextPage = reset ? 1 : page + 1
    const result = await talkingApi.list(nextPage)
    if (!present) return
    const combined = new Map((reset ? [] : chats.value).map((chat) => [chat.id, chat]))
    result.chats.forEach((chat) => combined.set(chat.id, chat))
    chats.value = [...combined.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id))
    hasMore.value = result.hasMore
    page = nextPage
  } catch (cause) {
    if (present) error.value = errorMessage(cause)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  topic.value = ''
  createError.value = ''
  showCreate.value = true
}

function closeCreate() {
  showCreate.value = false
  if (createError.value) void loadMore(true)
}

async function create() {
  if (settings.creating || topic.value.length > 500) return
  settings.creating = true
  createError.value = ''
  try {
    const result = await talkingApi.create(settings.language, settings.level, topic.value)
    if (!present) return
    settings.createdChat = result
    showCreate.value = false
    await router.push({ name: 'talking-chat', params: { chatId: result.chat.id } })
  } catch (cause) {
    if (present) createError.value = `${errorMessage(cause)}\nЕсли связь прервалась, проверьте историю перед повторным созданием.`
  } finally {
    settings.creating = false
  }
}

onMounted(() => { void loadMore() })
onBeforeRouteLeave(() => { present = false })
onBeforeUnmount(() => { present = false })
</script>

<template>
  <main class="app-content talking-list">
    <div class="talking-header">
      <TalkingSettingsButton />
    </div>
    <section class="talking-intro">
      <div class="talking-intro-icon"><van-icon name="service-o" size="30" /></div>
      <h1>Свободное общение</h1>
      <p>Общайтесь голосом с AI-преподавателем, разбирайте ошибки и получайте рекомендации.</p>
      <van-button type="primary" block icon="plus" :disabled="settings.creating" @click="openCreate">Новый разговор</van-button>
    </section>

    <section class="talking-history" aria-labelledby="talking-history-title">
      <h2 id="talking-history-title">История разговоров</h2>
      <p v-if="!loading && !error && !chats.length" class="talking-empty">Начните первый разговор, чтобы он появился в истории.</p>
      <RouterLink v-for="chat in chats" :key="chat.id" :to="{ name: 'talking-chat', params: { chatId: chat.id } }" class="talking-card">
        <div class="talking-card-top">
          <span>{{ talkingLanguageName(chat.language) }} · {{ chat.level }}</span>
          <van-tag :type="chat.status === 'active' ? 'primary' : 'default'" plain>{{ chat.status === 'active' ? 'В процессе' : 'Завершено' }}</van-tag>
        </div>
        <h3>{{ chat.topic || 'Свободный разговор' }}</h3>
        <div class="talking-card-bottom"><time :datetime="chat.updatedAt">{{ talkingDate(chat.updatedAt) }}</time><span>{{ chat.status === 'active' ? 'Продолжить' : 'Посмотреть' }} <van-icon name="arrow" /></span></div>
      </RouterLink>
      <p v-if="error" class="talking-error" role="alert">{{ error }}</p>
      <div v-if="loading" class="talking-loading" role="status" aria-label="Загружаем разговоры"><van-loading /></div>
      <van-button v-else-if="hasMore || error" block plain @click="loadMore()">{{ error ? 'Повторить загрузку' : 'Показать ещё' }}</van-button>
    </section>

    <van-dialog
      v-model:show="showCreate" title="Новый разговор" :show-confirm-button="false"
      :close-on-click-overlay="!settings.creating" :close-on-popstate="!settings.creating"
    >
      <form class="talking-create" @submit.prevent="create">
        <p>{{ talkingLanguageName(settings.language) }} · {{ settings.level }}</p>
        <van-field v-model="topic" type="textarea" label="Тема" label-align="top" placeholder="Например, путешествия или знакомство" maxlength="500" show-word-limit :autosize="{ minHeight: 70, maxHeight: 150 }" :disabled="settings.creating" />
        <p class="talking-create-hint">Можно оставить пустой — преподаватель начнёт свободный разговор.</p>
        <p v-if="createError" class="talking-error" role="alert">{{ createError }}</p>
        <van-button native-type="submit" block type="primary" :loading="settings.creating" loading-text="Готовим разговор…">Начать</van-button>
        <van-button block plain :disabled="settings.creating" @click="closeCreate">{{ createError ? 'Закрыть и проверить историю' : 'Отмена' }}</van-button>
      </form>
    </van-dialog>
  </main>
</template>

<style scoped>
.talking-list { padding: 0 16px 24px; }
.talking-header { display: flex; align-items: center; justify-content: center; min-height: 46px; margin-bottom: 24px; }
.talking-intro { max-width: 480px; margin: 0 auto 32px; text-align: center; }
.talking-intro-icon { display: grid; place-items: center; width: 64px; height: 64px; margin: 0 auto 16px; border-radius: 20px; background: color-mix(in srgb, var(--van-primary-color) 12%, transparent); color: var(--van-primary-color); }
.talking-intro h1 { margin: 0 0 12px; font-size: 24px; }
.talking-intro p { margin: 0 0 20px; color: var(--van-text-color-2); line-height: 1.6; }
.talking-history { max-width: 720px; margin: auto; }
.talking-history h2 { margin: 0 0 16px; font-size: 18px; }
.talking-card { display: block; padding: 16px; margin-bottom: 12px; border: 1px solid var(--van-border-color); border-radius: 16px; background: var(--app-surface-background); color: var(--van-text-color); }
.talking-card-top, .talking-card-bottom { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--van-text-color-2); }
.talking-card h3 { margin: 12px 0 16px; font-size: 17px; overflow-wrap: anywhere; }
.talking-card-bottom span { color: var(--van-primary-color); }
.talking-empty { padding: 24px 0; text-align: center; line-height: 1.6; color: var(--van-text-color-2); }
.talking-loading { display: grid; place-items: center; padding: 24px; }
.talking-error { color: var(--van-danger-color); white-space: pre-line; line-height: 1.5; }
.talking-create { display: grid; gap: 12px; padding: 16px 20px 20px; }
.talking-create > p { margin: 0; }
.talking-create :deep(.van-cell) { padding: 0; }
.talking-create-hint { font-size: 13px; line-height: 1.5; color: var(--van-text-color-2); }
</style>
