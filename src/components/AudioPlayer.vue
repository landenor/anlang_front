<script setup lang="ts">
import { Loading as VanLoading } from 'vant'
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { errorMessage } from '../api/http'
import { useAudioSettingsStore } from '../stores/audioSettings'
import { loadAudioWaveform } from '../utils/audioWaveform'
import { showToast } from '../utils/toast'

const props = withDefaults(defineProps<{
  src?: string
  label: string
  preload?: 'none' | 'metadata'
  variant?: 'waveform' | 'icon'
  disabled?: boolean
  beforePlay?: () => Promise<void>
}>(), { preload: 'none', variant: 'waveform', disabled: false })
const emit = defineEmits<{ 'playback-change': [active: boolean] }>()

const settings = useAudioSettingsStore()
const element = ref<HTMLAudioElement>()
const applying = ref(false)
const outputError = ref('')
const playbackError = ref('')
const active = ref(false)
const starting = ref(false)
const preparing = ref(false)
const buffering = ref(false)
const position = ref(0)
const mediaDuration = ref(0)
const decodedDuration = ref(0)
const amplitudes = ref<number[]>([])
const clipId = `audio-progress-${useId()}`
const error = computed(() => outputError.value || playbackError.value)
// У MediaRecorder длительность контейнера бывает неизвестной или приблизительной.
const duration = computed(() => decodedDuration.value || mediaDuration.value)
const progress = computed(() => duration.value > 0 ? Math.min(1, position.value / duration.value) : 0)
const bars = computed(() => amplitudes.value.map((value) => 2 + value * 30))
const buttonDisabled = computed(() => !props.src || props.disabled || applying.value || !!outputError.value
  || starting.value || preparing.value || (props.variant === 'icon' && active.value))
const seekDisabled = computed(() => buttonDisabled.value || duration.value <= 0)
const buttonLabel = computed(() => props.variant === 'waveform' && active.value ? 'Приостановить воспроизведение' : props.label)
let revision = 0
let playRevision = 0
let intentRevision = 0
let disposed = false
let animationFrame: number | undefined
let pending = Promise.resolve()

function formatTime(value: number) {
  const seconds = Math.max(0, Math.floor(value))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function setActive(value: boolean) {
  if (active.value === value) return
  active.value = value
  emit('playback-change', value)
}

function syncTime() {
  const audio = element.value
  if (!audio || !props.src || audio.currentSrc !== audio.src) return
  position.value = Number.isFinite(audio.currentTime) ? audio.currentTime : 0
  if (Number.isFinite(audio.duration) && audio.duration > 0) mediaDuration.value = audio.duration
}

function seek(event: Event) {
  const time = (event.target as HTMLInputElement).valueAsNumber
  if (seekDisabled.value || !element.value || !Number.isFinite(time)) return
  const target = Math.max(0, Math.min(duration.value, time))
  try {
    element.value.currentTime = target
    position.value = target
  } catch {
    playbackError.value = 'Не удалось перемотать аудио. Попробуйте ещё раз.'
  }
}

function stopTracking() {
  if (animationFrame !== undefined) cancelAnimationFrame(animationFrame)
  animationFrame = undefined
}

function finishPlayback() {
  playRevision++
  starting.value = false
  buffering.value = false
  stopTracking()
  syncTime()
  setActive(false)
}

function resetPlayback() {
  element.value?.pause()
  finishPlayback()
}

function pause() {
  intentRevision++
  preparing.value = false
  resetPlayback()
}

function trackProgress() {
  syncTime()
  animationFrame = requestAnimationFrame(trackProgress)
}

function onPlaying() {
  if (!element.value || element.value.paused) return
  starting.value = false
  buffering.value = false
  setActive(true)
  stopTracking()
  if (props.variant === 'waveform') trackProgress()
}

function onPause() {
  // Событие от предыдущего запуска может прийти уже после нового play().
  if (element.value?.paused) finishPlayback()
}

function onEnded() {
  finishPlayback()
  if (duration.value) position.value = duration.value
}

function onError() {
  if (!props.src || !element.value?.error) return
  playbackError.value = 'Не удалось воспроизвести аудио. Попробуйте ещё раз.'
  pause()
}

async function togglePlayback() {
  if (buttonDisabled.value) return
  if (props.variant === 'waveform' && active.value) {
    pause()
    return
  }
  await play()
}

async function play(): Promise<boolean> {
  if (disposed || !element.value || !props.src || props.disabled || preparing.value || starting.value) return false
  const previousSrc = props.src
  const resumeAt = element.value.ended ? 0 : position.value
  const intent = ++intentRevision
  preparing.value = true
  setActive(true)
  try {
    if (props.beforePlay) await props.beforePlay()
    await nextTick()
    await pending
    if (intent !== intentRevision || disposed || props.disabled || outputError.value) return false
    const audio = element.value
    if (!audio) return false
    if (props.variant === 'icon' || audio.ended) {
      audio.currentTime = 0
      position.value = 0
    } else if (props.src !== previousSrc && resumeAt > 0) {
      // Обновление подписанной ссылки сохраняет выбранную позицию в той же записи.
      audio.currentTime = resumeAt
      position.value = resumeAt
    }
    if (playbackError.value) audio.load()
    playbackError.value = ''
    starting.value = true
    setActive(true)
    const current = ++playRevision
    await audio.play()
    return intent === intentRevision && current === playRevision && !disposed
  } catch (cause) {
    if (intent !== intentRevision || disposed) return false
    playbackError.value = cause instanceof DOMException && cause.name === 'NotAllowedError'
      ? 'Нажмите кнопку воспроизведения, чтобы прослушать ответ.'
      : cause instanceof Error && cause.name === 'ApiError' ? errorMessage(cause) : 'Не удалось воспроизвести аудио. Попробуйте ещё раз.'
    pause()
    return false
  } finally {
    if (intent === intentRevision) {
      preparing.value = false
      if (!starting.value && element.value?.paused) setActive(false)
    }
  }
}

watch([element, () => settings.outputDeviceId], ([audio, deviceId]) => {
  const current = ++revision
  if (!audio) return
  pause()
  applying.value = true
  outputError.value = ''
  // Последовательное переключение не даёт запоздавшему запросу вернуть старое устройство.
  pending = pending.then(async () => {
    if (current !== revision) return
    try {
      if (typeof audio.setSinkId === 'function') {
        await audio.setSinkId(deviceId)
      }
    } catch {
      if (current === revision) {
        outputError.value = 'Не удалось включить выбранные наушники или динамики. Выберите другое устройство в настройках звука и микрофона.'
      }
    } finally {
      if (current === revision) applying.value = false
    }
  })
}, { flush: 'post' })

watch(() => props.src, () => {
  // Обновление подписанной ссылки во время beforePlay не отменяет ожидаемый запуск.
  if (preparing.value) resetPlayback()
  else pause()
  position.value = 0
  mediaDuration.value = 0
  playbackError.value = ''
}, { flush: 'sync' })

watch([() => props.src, () => props.variant], async ([src, variant], _, onCleanup) => {
  amplitudes.value = []
  decodedDuration.value = 0
  if (!src || variant !== 'waveform') return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const waveform = await loadAudioWaveform(src, controller.signal)
    if (controller.signal.aborted) return
    amplitudes.value = waveform.amplitudes
    decodedDuration.value = waveform.duration
  } catch {
    // Если браузер не декодирует запись, остаётся обычная полоса прогресса.
  }
}, { immediate: true })

watch(error, (message) => {
  if (message && props.variant === 'icon') showToast(message)
})

onBeforeUnmount(() => {
  disposed = true
  revision++
  pause()
  element.value?.removeAttribute('src')
  element.value?.load()
})

defineExpose({ pause, play })
</script>

<template>
  <div v-show="variant === 'icon' || src" class="audio-player" :class="{ 'audio-player--icon': variant === 'icon' }">
    <audio
      ref="element" hidden :src="src" :preload="preload" aria-hidden="true"
      @playing="onPlaying" @pause="onPause" @ended="onEnded" @error="onError"
      @timeupdate="syncTime" @loadedmetadata="syncTime" @durationchange="syncTime"
      @waiting="buffering = active"
    />
    <div class="audio-player-controls">
      <button
        type="button" class="audio-player-button" :class="{ 'audio-player-button--active': active }"
        :disabled="buttonDisabled" :aria-label="buttonLabel" :title="error || buttonLabel"
        :aria-pressed="variant === 'waveform' ? active : undefined" :aria-busy="starting || buffering"
        @click="togglePlayback"
      >
        <van-loading v-if="starting || buffering" :size="22" color="currentColor" aria-hidden="true" />
        <svg v-else-if="variant === 'icon'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="m11 4-6 5H2v6h3l6 5V4Z" />
          <path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
        </svg>
        <svg v-else width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
          <path v-if="active" d="M6 4h4v16H6zm8 0h4v16h-4z" />
          <path v-else d="M7 3.5v17L21 12Z" />
        </svg>
      </button>
      <div v-if="variant === 'waveform'" class="audio-player-timeline">
        <div class="audio-player-progress">
          <svg v-if="bars.length" viewBox="0 0 192 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs><clipPath :id="clipId"><rect :width="192 * progress" height="32" /></clipPath></defs>
            <g class="audio-player-waveform">
              <rect v-for="(height, index) in bars" :key="index" :x="index * 4 + 1" :y="(32 - height) / 2" width="2" :height="height" rx="1" />
            </g>
            <g class="audio-player-waveform-played" :clip-path="`url(#${clipId})`">
              <rect v-for="(height, index) in bars" :key="index" :x="index * 4 + 1" :y="(32 - height) / 2" width="2" :height="height" rx="1" />
            </g>
          </svg>
          <div v-else class="audio-player-track"><span :style="{ width: `${progress * 100}%` }" /></div>
          <input
            class="audio-player-seek" type="range" min="0" :max="duration" step="0.1" :value="position"
            :disabled="seekDisabled" aria-label="Перемотка аудио"
            :aria-valuetext="`${formatTime(position)} из ${duration ? formatTime(duration) : 'неизвестной длительности'}`"
            title="Нажмите или потяните, чтобы перемотать" @input="seek"
          />
        </div>
        <div class="audio-player-time" aria-hidden="true">{{ formatTime(position) }} / {{ duration ? formatTime(duration) : '—:—' }}</div>
      </div>
    </div>
    <p v-if="error && variant === 'waveform'" class="audio-player-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.audio-player { min-width: 0; }
.audio-player-controls { display: flex; align-items: center; gap: 12px; min-width: 0; }
.audio-player-button { display: grid; place-items: center; flex: 0 0 44px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--van-button-primary-background); color: var(--van-white); cursor: pointer; }
.audio-player-button:focus-visible { outline: 3px solid var(--van-primary-color); outline-offset: 3px; }
.audio-player-button:disabled { opacity: .45; cursor: default; }
.audio-player-timeline { flex: 1; min-width: 0; }
.audio-player-progress { position: relative; display: flex; align-items: center; height: 32px; }
.audio-player-progress:focus-within { outline: 3px solid var(--van-primary-color); outline-offset: 3px; border-radius: 4px; }
.audio-player-seek { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.audio-player-seek:disabled { cursor: default; }
.audio-player-progress svg { display: block; width: 100%; height: 32px; }
.audio-player-waveform { fill: var(--van-text-color-3); opacity: .5; }
.audio-player-waveform-played { fill: var(--van-primary-color); }
.audio-player-track { width: 100%; height: 3px; border-radius: 2px; overflow: hidden; background: var(--van-border-color); }
.audio-player-track span { display: block; height: 100%; background: var(--van-primary-color); }
.audio-player-time { color: var(--van-text-color-2); font-size: 12px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.audio-player-error { margin: 8px 0 0; color: var(--van-danger-color); font-size: 14px; line-height: 1.5; }
.audio-player--icon { flex: 0 0 44px; width: 44px; }
.audio-player--icon .audio-player-button { background: transparent; color: var(--van-text-color-2); }
.audio-player--icon .audio-player-button--active { opacity: 1; color: var(--van-primary-color); background: color-mix(in srgb, var(--van-primary-color) 12%, transparent); }
</style>
