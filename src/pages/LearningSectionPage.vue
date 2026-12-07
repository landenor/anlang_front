<script setup lang="ts">
import { Button as VanButton, Icon as VanIcon, Loading as VanLoading } from 'vant'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRouter } from 'vue-router'
import { ApiError, errorMessage } from '../api/http'
import { learningApi, type LearningChat, type LearningSection } from '../api/learning'
import AppHeader from '../components/AppHeader.vue'
import { useLearningStore } from '../stores/learning'
import { getLearningSection } from '../utils/learning'
import { talkingDate } from '../utils/talking'
import '../styles/learning.css'

const props = defineProps<{ moduleNumber: string; sectionId: string }>()
const router = useRouter()
const store = useLearningStore()
const section = ref<LearningSection>()
const chats = ref<LearningChat[]>([])
const sectionLoading = ref(true)
const chatsLoading = ref(false)
const hasMore = ref(false)
const sectionError = ref('')
const chatsError = ref('')
const createError = ref('')
const creating = ref(false)
let page = 0
let present = true

async function loadChats(reset = false) {
  if (!section.value || chatsLoading.value) return
  chatsLoading.value = true
  chatsError.value = ''
  if (reset) {
    page = 0
    hasMore.value = false
  }
  try {
    const result = await learningApi.list(section.value.id, page + 1)
    if (!present) return
    const combined = new Map((reset ? [] : chats.value).map((chat) => [chat.id, chat]))
    result.chats.forEach((chat) => combined.set(chat.id, chat))
    chats.value = [...combined.values()]
    page++
    hasMore.value = result.hasMore
  } catch (cause) {
    if (present) chatsError.value = errorMessage(cause)
  } finally {
    chatsLoading.value = false
  }
}

async function loadSection() {
  sectionLoading.value = true
  sectionError.value = ''
  try {
    const result = await getLearningSection(props.moduleNumber, props.sectionId)
    if (!present) return
    section.value = result
    void loadChats()
  } catch (cause) {
    if (present) sectionError.value = errorMessage(cause)
  } finally {
    sectionLoading.value = false
  }
}

function chatRoute(chatId: string) {
  return { name: 'learning-chat', params: { moduleNumber: props.moduleNumber, sectionId: props.sectionId, chatId } }
}

async function create() {
  const currentSection = section.value
  if (!present || !currentSection || store.creating || chatsLoading.value) return
  store.creating = true
  creating.value = true
  createError.value = ''
  try {
    const result = await learningApi.create(currentSection.id)
    if (!present) return
    store.createdChat = { result, section: currentSection }
    if (await router.push(chatRoute(result.chat.id))) {
      store.createdChat = undefined
      if (present) await loadChats(true)
    }
  } catch (cause) {
    if (!present) return
    createError.value = errorMessage(cause)
    if (!(cause instanceof ApiError) || cause.status === 0 || cause.status >= 500) {
      createError.value += '\nПроверьте историю перед повторным началом занятия.'
      await loadChats(true)
    }
  } finally {
    store.creating = false
    creating.value = false
  }
}

onMounted(loadSection)
onBeforeRouteLeave(() => { present = false })
onBeforeUnmount(() => { present = false })
</script>

<template>
  <div class="learning-detail-layout">
    <AppHeader title="Раздел обучения" :back-to="{ name: 'learning-module', params: { moduleNumber } }" />
    <main class="app-content learning-detail-page">
      <div v-if="sectionLoading" class="learning-detail-state" role="status"><van-loading>Загружаем раздел…</van-loading></div>
      <div v-else-if="sectionError" class="learning-detail-state">
        <p class="learning-detail-error" role="alert">{{ sectionError }}</p>
        <van-button plain @click="loadSection">Повторить загрузку</van-button>
      </div>
      <template v-else-if="section">
        <header class="learning-detail-heading">
          <p>Раздел {{ section.sectionNumber }} · {{ section.level }}</p>
          <h1>{{ section.topic }}</h1>
          <van-button type="primary" icon="plus" :disabled="store.creating || chatsLoading" :loading="creating" loading-text="Готовим занятие…" @click="create">
            Начать занятие
          </van-button>
          <p v-if="createError" class="learning-detail-error" role="alert">{{ createError }}</p>
        </header>
        <section aria-labelledby="learning-history-heading">
          <h2 id="learning-history-heading">История занятий</h2>
          <ul v-if="chats.length" class="learning-detail-list">
            <li v-for="chat in chats" :key="chat.id">
              <RouterLink :to="chatRoute(chat.id)" class="learning-detail-card">
                <van-icon name="chat-o" class="learning-section-number" aria-hidden="true" />
                <span class="learning-card-title">Занятие от <time :datetime="chat.createdAt">{{ talkingDate(chat.createdAt) }}</time></span>
                <van-icon name="arrow" aria-hidden="true" />
              </RouterLink>
            </li>
          </ul>
          <div v-if="chatsLoading" class="learning-detail-state" role="status"><van-loading>Загружаем занятия…</van-loading></div>
          <div v-else-if="chatsError" class="learning-detail-state">
            <p class="learning-detail-error" role="alert">{{ chatsError }}</p>
            <van-button plain @click="loadChats(page === 0)">Повторить загрузку</van-button>
          </div>
          <p v-else-if="!chats.length" class="learning-detail-state">В этом разделе пока нет занятий.</p>
          <van-button v-else-if="hasMore" block plain @click="loadChats()">Показать ещё</van-button>
        </section>
      </template>
    </main>
  </div>
</template>
