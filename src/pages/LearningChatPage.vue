<script setup lang="ts">
import { Button as VanButton, Icon as VanIcon, Loading as VanLoading, showConfirmDialog } from 'vant'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRoute } from 'vue-router'
import { ApiError, errorMessage } from '../api/http'
import { learningApi, type LearningChat, type LearningMessage } from '../api/learning'
import AudioPlayer from '../components/AudioPlayer.vue'
import { useHoldRecorder } from '../composables/useHoldRecorder'
import { useLearningStore } from '../stores/learning'
import { learningLanguageName } from '../utils/learning'

const route = useRoute()
const chatId = String(route.params.chatId)
const learning = useLearningStore()
const chat = ref<LearningChat>()
const messages = ref<LearningMessage[]>([])
const log = ref<HTMLElement>()
const loading = ref(true)
const refreshing = ref(false)
const sending = ref(false)
const completing = ref(false)
const retrying = ref(false)
const pageError = ref('')
const actionError = ref('')
const autoplayNotice = ref('')
const editingMessageId = ref<string>()
const pendingAudio = shallowRef<{ audio: Blob; messageId?: string }>()
const pendingUrl = ref('')
const uncertain = ref(false)
const pendingPlayer = ref<InstanceType<typeof AudioPlayer>>()
const players = new Map<string, InstanceType<typeof AudioPlayer>>()
let present = true
let refreshPromise: Promise<void> | undefined

const { phase, error: recordingError, start, release, cancel } = useHoldRecorder((audio) => { void send(audio, editingMessageId.value) })
const busy = computed(() => loading.value || refreshing.value || sending.value || completing.value || retrying.value || phase.value !== 'idle')
const completed = computed(() => chat.value?.status === 'completed')
const lastUserMessage = computed(() => [...messages.value].reverse().find((message) => message.role === 'user'))
const replacementUnavailable = computed(() => {
  const messageId = pendingAudio.value?.messageId ?? editingMessageId.value
  return !!messageId && !canEditMessage(messageId)
})
const playbackDisabled = computed(() => sending.value || completing.value || retrying.value || phase.value !== 'idle')
const status = computed(() => {
  if (sending.value) return 'Распознаём речь и готовим ответ преподавателя…'
  if (completing.value) return 'Подводим итоги занятия…'
  if (refreshing.value || retrying.value) return 'Обновляем занятие…'
  if (phase.value === 'permission') return 'Разрешите доступ к микрофону и продолжайте удерживать кнопку'
  if (phase.value === 'recording') return 'Идёт запись. Отпустите кнопку, чтобы отправить'
  if (phase.value === 'finishing') return 'Завершаем запись…'
  return 'Удерживайте микрофон, пока говорите'
})

function setPlayer(id: string, value: unknown) {
  if (value) players.set(id, value as InstanceType<typeof AudioPlayer>)
  else players.delete(id)
}

function pauseAll(except?: string) {
  players.forEach((player, id) => { if (id !== except) player.pause() })
  if (except !== 'pending') pendingPlayer.value?.pause()
}

function playbackChanged(id: string, active: boolean) {
  if (active) {
    autoplayNotice.value = ''
    pauseAll(id)
  }
}

function mergeMessages(incoming: LearningMessage[]) {
  // При перезаписи ID меняются, а позиции пары в истории сохраняются.
  const merged = new Map(messages.value.map((message) => [message.sequence, message]))
  incoming.forEach((message) => merged.set(message.sequence, message))
  messages.value = [...merged.values()].sort((a, b) => a.sequence - b.sequence)
}

async function scrollToEnd() {
  await nextTick()
  if (present) log.value?.scrollTo({ top: log.value.scrollHeight, behavior: 'smooth' })
}

function clearPendingAudio() {
  pendingPlayer.value?.pause()
  pendingAudio.value = undefined
  if (pendingUrl.value) URL.revokeObjectURL(pendingUrl.value)
  pendingUrl.value = ''
  uncertain.value = false
}

function discardAudio() {
  clearPendingAudio()
  editingMessageId.value = undefined
  recordingError.value = ''
}

function canEditMessage(messageId: string) {
  return !completed.value && lastUserMessage.value?.id === messageId
}

function editMessage(messageId: string) {
  if (!present || busy.value || pendingAudio.value || editingMessageId.value || !canEditMessage(messageId)) return
  pauseAll()
  actionError.value = ''
  autoplayNotice.value = ''
  recordingError.value = ''
  editingMessageId.value = messageId
  void scrollToEnd()
}

function cancelEdit() {
  if (sending.value || completing.value || refreshing.value || retrying.value) return
  cancel()
  discardAudio()
  actionError.value = ''
  autoplayNotice.value = ''
}

function refreshChat(): Promise<void> {
  if (refreshPromise) return refreshPromise
  refreshing.value = true
  refreshPromise = Promise.all([learningApi.get(chatId), learningApi.messages(chatId)])
    .then(([details, history]) => {
      if (!present) return
      chat.value = details
      messages.value = [...history.messages].sort((a, b) => a.sequence - b.sequence)
      if (details.status === 'completed') discardAudio()
    })
    .finally(() => {
      refreshing.value = false
      refreshPromise = undefined
    })
  return refreshPromise
}

async function load() {
  loading.value = true
  pageError.value = ''
  try {
    await refreshChat()
    if (present) void scrollToEnd()
  } catch (cause) {
    if (present) pageError.value = errorMessage(cause)
  } finally {
    loading.value = false
  }
}

async function prepareAudio(id: string) {
  if (!present || document.hidden) throw new Error('Страница занятия закрыта.')
  const message = messages.value.find((value) => value.id === id)
  if (!message || new Date(message.audioUrlExpiresAt).getTime() <= Date.now() + 30_000) await refreshChat()
}

async function autoplay(id: string) {
  await nextTick()
  if (!present || document.hidden || completed.value || editingMessageId.value || pendingAudio.value || phase.value !== 'idle') return
  pauseAll(id)
  const played = await players.get(id)?.play()
  if (!played && present && !document.hidden) autoplayNotice.value = 'Нажмите кнопку воспроизведения у ответа, чтобы прослушать преподавателя.'
}

async function send(audio: Blob, messageId?: string) {
  if (!present || busy.value || !chat.value || completed.value) return
  if (messageId && !canEditMessage(messageId)) return
  pauseAll()
  clearPendingAudio()
  pendingAudio.value = { audio, messageId }
  sending.value = true
  actionError.value = ''
  autoplayNotice.value = ''
  let replyId: string | undefined
  void scrollToEnd()
  try {
    const result = await learningApi.audio(chatId, audio, messageId)
    if (!present) return
    mergeMessages([result.userMessage, result.assistantMessage])
    discardAudio()
    replyId = result.assistantMessage.id
  } catch (cause) {
    if (!present) return
    actionError.value = errorMessage(cause)
    uncertain.value = cause instanceof ApiError && (cause.status === 0 || cause.status >= 500)
    if (cause instanceof ApiError && (cause.status === 409 || (messageId && cause.status === 404) || uncertain.value)) {
      try { await refreshChat() }
      catch (refreshCause) { if (present) actionError.value += `\nНе удалось обновить историю: ${errorMessage(refreshCause)}` }
    }
    if (present && pendingAudio.value) pendingUrl.value = URL.createObjectURL(pendingAudio.value.audio)
  } finally {
    sending.value = false
    if (present) {
      void scrollToEnd()
      if (replyId) void autoplay(replyId)
    }
  }
}

async function retryAudio() {
  if (busy.value || !pendingAudio.value || replacementUnavailable.value) return
  const recording = pendingAudio.value
  pauseAll()
  retrying.value = true
  let shouldRetry = false
  try {
    await refreshChat()
    if (!present || completed.value || pendingAudio.value !== recording || replacementUnavailable.value) return
    if (uncertain.value) {
      try {
        await showConfirmDialog({
          title: recording.messageId ? 'Повторить замену сообщения?' : 'Отправить запись ещё раз?',
          message: recording.messageId
            ? 'Результат предыдущей замены неизвестен. Проверьте обновлённую историю. Повтор заменит выбранную реплику и заново создаст ответ преподавателя.'
            : 'Проверьте обновлённую историю: запись могла уже сохраниться. Повторная отправка создаст новый обмен сообщениями.',
          confirmButtonText: recording.messageId ? 'Повторить замену' : 'Отправить ещё раз',
          cancelButtonText: 'Отмена',
        })
      } catch { return }
    }
    shouldRetry = present && !completed.value && pendingAudio.value === recording && !replacementUnavailable.value
  } catch (cause) {
    if (present) actionError.value = errorMessage(cause)
  } finally {
    retrying.value = false
  }
  if (shouldRetry) await send(recording.audio, recording.messageId)
}

async function complete() {
  if (busy.value || completed.value || pendingAudio.value || editingMessageId.value || !chat.value) return
  pauseAll()
  completing.value = true
  actionError.value = ''
  try {
    const summary = await learningApi.complete(chatId)
    if (!present || !chat.value) return
    chat.value = { ...chat.value, status: 'completed', summary }
    void scrollToEnd()
  } catch (cause) {
    if (!present) return
    actionError.value = errorMessage(cause)
    if (cause instanceof ApiError && (cause.status === 409 || cause.status === 0 || cause.status >= 500)) {
      try { await refreshChat() }
      catch (refreshCause) { if (present) actionError.value += `\n${errorMessage(refreshCause)}` }
    }
  } finally {
    completing.value = false
  }
}

function begin(key: string) {
  if (!present || busy.value || pendingAudio.value || completed.value || replacementUnavailable.value) return
  pauseAll()
  actionError.value = ''
  void start(key)
}

function pointerDown(event: PointerEvent) {
  if (event.button !== 0 || busy.value || pendingAudio.value) return
  event.preventDefault()
  const button = event.currentTarget as HTMLElement
  button.setPointerCapture(event.pointerId)
  begin(`pointer:${event.pointerId}`)
}

function keyDown(event: KeyboardEvent) {
  if (event.code !== 'Space' && event.code !== 'Enter') return
  event.preventDefault()
  if (!event.repeat) begin(`key:${event.code}`)
}

function keyUp(event: KeyboardEvent) {
  if (event.code !== 'Space' && event.code !== 'Enter') return
  event.preventDefault()
  release(`key:${event.code}`)
}

function stopMedia() {
  cancel()
  pauseAll()
}

function visibilityChanged() {
  if (document.hidden) stopMedia()
}

function leave() {
  present = false
  stopMedia()
  discardAudio()
}

onMounted(async () => {
  document.addEventListener('visibilitychange', visibilityChanged)
  window.addEventListener('blur', stopMedia)
  const created = learning.takeCreatedChat(chatId)
  if (created) {
    chat.value = created.chat
    messages.value = [created.firstMessage]
    loading.value = false
    void autoplay(created.firstMessage.id)
  } else await load()
})
onBeforeRouteLeave(leave)
onBeforeUnmount(() => {
  leave()
  document.removeEventListener('visibilitychange', visibilityChanged)
  window.removeEventListener('blur', stopMedia)
})
</script>

<template>
  <main class="learning-chat-page">
    <div class="learning-chat-heading">
      <RouterLink to="/learning" class="learning-chat-back" aria-label="К списку занятий">
        <van-icon name="arrow-left" aria-hidden="true" />
      </RouterLink>
      <template v-if="chat">
        <div><strong>{{ learningLanguageName(chat.language) }} · {{ chat.level }}</strong><p>{{ chat.topic || 'Свободный разговор' }}</p></div>
        <van-button v-if="!completed" size="small" plain :disabled="busy || !!pendingAudio || !!editingMessageId" :loading="completing" @click="complete">Завершить</van-button>
        <span v-else class="learning-completed">Завершено</span>
      </template>
    </div>
    <div v-if="loading" class="learning-chat-loading" role="status" aria-label="Загружаем занятие"><van-loading /></div>
    <div v-else-if="pageError" class="learning-chat-loading">
      <p class="learning-chat-error" role="alert">{{ pageError }}</p>
      <van-button plain @click="load">Повторить загрузку</van-button>
    </div>
    <template v-else-if="chat">
      <div ref="log" class="learning-chat-log" role="log" aria-label="Диалог с преподавателем" aria-live="polite">
        <article v-for="message in messages" :key="message.id" class="learning-message" :class="{ 'learning-message-user': message.role === 'user', 'learning-message-editing': message.id === editingMessageId }">
          <div class="learning-message-heading">
            <span class="learning-message-role">{{ message.role === 'user' ? 'Вы' : 'Преподаватель' }}</span>
            <van-button
              v-if="!completed && message.id === lastUserMessage?.id" size="small" plain icon="edit"
              :disabled="busy || !!pendingAudio || !!editingMessageId" @click="editMessage(message.id)"
            >Перезаписать</van-button>
          </div>
          <p :lang="chat.language" class="learning-message-text">{{ message.text }}</p>
          <AudioPlayer
            :ref="(value) => setPlayer(message.id, value)" :src="message.audioUrl"
            :label="message.role === 'user' ? 'Прослушать свою реплику' : 'Прослушать преподавателя'"
            :disabled="playbackDisabled" :before-play="() => prepareAudio(message.id)"
            @playback-change="playbackChanged(message.id, $event)"
          />
          <template v-if="message.role === 'user'">
            <details v-if="message.corrections.length" class="learning-corrections">
              <summary>Разбор ошибок · {{ message.corrections.length }}</summary>
              <p v-if="message.correctedText" :lang="chat.language" class="learning-corrected">{{ message.correctedText }}</p>
              <div v-for="(correction, index) in message.corrections" :key="index" class="learning-correction">
                <span class="learning-correction-type">{{ correction.type === 'grammar' ? 'Грамматика' : 'Словарь' }}</span>
                <p :lang="chat.language"><del>{{ correction.original }}</del> → <strong>{{ correction.corrected }}</strong></p>
                <p>{{ correction.explanation }}</p>
              </div>
            </details>
            <p v-else class="learning-no-corrections"><van-icon name="passed" /> Замечаний нет</p>
          </template>
        </article>
        <p v-if="sending" class="learning-chat-pending" role="status"><van-loading size="18" /> Преподаватель готовит ответ…</p>
        <section v-if="chat.summary" class="learning-summary" aria-labelledby="learning-summary-title">
          <h2 id="learning-summary-title">Итоги занятия</h2>
          <div class="learning-summary-counts"><span>Ваших реплик: <strong>{{ chat.summary.userMessageCount }}</strong></span><span>Замечаний: <strong>{{ chat.summary.correctionCount }}</strong></span></div>
          <p>{{ chat.summary.review }}</p>
          <h3 v-if="chat.summary.recommendations.length">Что повторить</h3>
          <ul><li v-for="(recommendation, index) in chat.summary.recommendations" :key="index">{{ recommendation }}</li></ul>
          <RouterLink to="/learning">К списку занятий <van-icon name="arrow" /></RouterLink>
        </section>
      </div>

      <div class="learning-chat-controls">
        <p v-if="actionError" class="learning-chat-error" role="alert">{{ actionError }}</p>
        <p v-if="autoplayNotice" class="learning-chat-notice" role="status">{{ autoplayNotice }}</p>
        <template v-if="!completed">
          <div v-if="editingMessageId" class="learning-edit" role="status">
            <p>Перезаписываем последнее сообщение. Ответ преподавателя будет создан заново.</p>
            <van-button size="small" plain :disabled="sending || completing || refreshing || retrying" @click="cancelEdit">Отмена</van-button>
          </div>
          <p v-if="replacementUnavailable" class="learning-chat-error" role="alert">
            Сообщение уже изменено или перестало быть последним.
            {{ pendingAudio ? 'Удалите запись и выберите сообщение заново.' : 'Отмените перезапись и выберите сообщение заново.' }}
          </p>
          <div v-if="pendingAudio && !sending" class="learning-retry">
            <p>Запись сохранена до выхода со страницы. Проверьте историю перед повторной отправкой.</p>
            <AudioPlayer ref="pendingPlayer" :src="pendingUrl || undefined" label="Прослушать неотправленную запись" :disabled="playbackDisabled" @playback-change="playbackChanged('pending', $event)" />
            <div class="learning-retry-actions"><van-button size="small" type="primary" :disabled="busy || replacementUnavailable" @click="retryAudio">Повторить отправку</van-button><van-button size="small" plain :disabled="busy" @click="discardAudio(); actionError = ''">Удалить запись</van-button></div>
          </div>
          <template v-else>
            <p class="learning-chat-status" role="status">{{ status }}</p>
            <p v-if="recordingError" class="learning-chat-error" role="alert">{{ recordingError }}</p>
            <button
              type="button" class="learning-mic" :class="{ 'learning-mic-active': phase === 'recording' }"
              :disabled="sending || completing || refreshing || retrying || replacementUnavailable || phase === 'finishing'"
              :aria-label="editingMessageId ? 'Удерживайте для перезаписи последнего сообщения' : 'Удерживайте для записи голосового сообщения'" :aria-pressed="phase === 'recording'"
              @pointerdown="pointerDown" @pointerup="release(`pointer:${$event.pointerId}`)"
              @pointercancel="cancel" @lostpointercapture="release(`pointer:${$event.pointerId}`)"
              @keydown="keyDown" @keyup="keyUp" @blur="cancel" @contextmenu.prevent
            >
              <van-loading v-if="sending || completing || phase === 'finishing'" size="26" color="currentColor" />
              <svg v-else width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /></svg>
            </button>
          </template>
        </template>
      </div>
    </template>
  </main>
</template>

<style scoped>
.learning-chat-page { display: flex; flex: 1; flex-direction: column; min-height: 0; overflow: hidden; }
.learning-chat-loading { display: flex; flex: 1; flex-direction: column; gap: 16px; align-items: center; justify-content: center; padding: 24px; }
.learning-chat-heading { display: flex; flex-shrink: 0; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--van-border-color); background: var(--van-background-2); }
.learning-chat-heading > div { flex: 1; min-width: 0; }
.learning-chat-back { display: grid; flex-shrink: 0; place-items: center; width: 40px; height: 40px; margin-left: -8px; font-size: 20px; }
.learning-chat-heading strong { font-size: 14px; }
.learning-chat-heading p { margin: 4px 0 0; color: var(--van-text-color-2); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.learning-chat-heading .van-button { flex-shrink: 0; }
.learning-completed { font-size: 13px; color: var(--van-text-color-2); }
.learning-chat-log { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 16px; overscroll-behavior: contain; }
.learning-message { width: fit-content; min-width: min(260px, 100%); max-width: min(92%, 600px); margin: 0 auto 16px 0; padding: 16px; border: 1px solid var(--van-border-color); border-radius: 18px 18px 18px 4px; background: var(--van-background-2); overflow-wrap: anywhere; }
.learning-message-user { margin-left: auto; margin-right: 0; border-color: color-mix(in srgb, var(--van-primary-color) 45%, var(--van-border-color)); border-radius: 18px 18px 4px 18px; }
.learning-message-editing { border-color: var(--van-primary-color); box-shadow: 0 0 0 2px color-mix(in srgb, var(--van-primary-color) 18%, transparent); }
.learning-message-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.learning-message-role { color: var(--van-text-color-2); font-size: 12px; }
.learning-message-text { margin: 10px 0 14px; font-size: 17px; line-height: 1.6; white-space: pre-wrap; }
.learning-corrections { margin-top: 14px; border-top: 1px solid var(--van-border-color); padding-top: 12px; font-size: 14px; line-height: 1.6; }
.learning-corrections summary { color: var(--van-primary-color); cursor: pointer; }
.learning-corrected { font-weight: 600; white-space: pre-wrap; }
.learning-correction { margin-top: 12px; }
.learning-correction p { margin: 6px 0; white-space: pre-wrap; }
.learning-correction-type { color: var(--van-text-color-2); font-size: 12px; }
.learning-correction del { color: var(--van-danger-color); }
.learning-no-corrections { margin: 12px 0 0; font-size: 13px; color: var(--van-success-color); }
.learning-chat-pending { display: flex; gap: 8px; align-items: center; color: var(--van-text-color-2); font-size: 14px; }
.learning-summary { max-width: 720px; margin: 24px auto 0; padding: 20px; background: var(--van-background-2); border: 1px solid var(--van-border-color); border-radius: 18px; line-height: 1.6; overflow-wrap: anywhere; }
.learning-summary h2 { margin: 0 0 12px; font-size: 22px; }
.learning-summary h3 { font-size: 16px; }
.learning-summary p { white-space: pre-wrap; }
.learning-summary ul { padding-left: 20px; list-style: disc; }
.learning-summary li + li { margin-top: 8px; }
.learning-summary-counts { display: flex; flex-wrap: wrap; gap: 8px 20px; font-size: 14px; color: var(--van-text-color-2); }
.learning-chat-controls { flex-shrink: 0; padding: 8px 16px 14px; border-top: 1px solid var(--van-border-color); background: var(--van-background-2); max-height: 45dvh; overflow-y: auto; }
.learning-chat-controls:empty { display: none; }
.learning-edit { display: flex; align-items: center; gap: 12px; max-width: 600px; margin: 0 auto 12px; }
.learning-edit p { flex: 1; margin: 0; color: var(--van-text-color-2); font-size: 13px; line-height: 1.5; }
.learning-edit .van-button { flex-shrink: 0; }
.learning-chat-status, .learning-chat-notice { margin: 4px 0 12px; text-align: center; font-size: 13px; line-height: 1.5; color: var(--van-text-color-2); }
.learning-chat-error { margin: 4px 0 12px; text-align: center; color: var(--van-danger-color); font-size: 14px; line-height: 1.5; white-space: pre-line; }
.learning-mic { display: grid; place-items: center; width: 72px; height: 72px; margin: auto; border: 0; border-radius: 50%; background: var(--van-button-primary-background); color: var(--van-white); cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.learning-mic-active { background: var(--app-recording-background); box-shadow: 0 0 0 4px color-mix(in srgb, var(--van-danger-color) 22%, transparent); }
.learning-mic:disabled { opacity: .45; cursor: default; }
.learning-mic:focus-visible { outline: 3px solid var(--van-primary-color); outline-offset: 3px; }
.learning-retry { display: grid; gap: 12px; max-width: 600px; margin: auto; }
.learning-retry > p { margin: 0; color: var(--van-text-color-2); font-size: 13px; line-height: 1.5; }
.learning-retry-actions { display: flex; flex-wrap: wrap; gap: 8px; }
@media (prefers-reduced-motion: reduce) { .learning-chat-log { scroll-behavior: auto; } }
</style>
