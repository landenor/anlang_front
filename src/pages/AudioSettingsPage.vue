<script setup lang="ts">
import { ActionSheet as VanActionSheet, Button as VanButton, CellGroup as VanCellGroup, Cell as VanCell, type ActionSheetAction } from 'vant'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import AudioPlayer from '../components/AudioPlayer.vue'
import { useHoldRecorder } from '../composables/useHoldRecorder'
import { useAudioSettingsStore } from '../stores/audioSettings'
import { microphoneError, type AudioOutputDevices } from '../utils/audio'

const { title, backTo } = useRoute().meta
const settings = useAudioSettingsStore()
const mediaDevices: AudioOutputDevices | undefined = navigator.mediaDevices
const canRecord = !!mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
const canChooseOutput = typeof HTMLMediaElement.prototype.setSinkId === 'function'
const canRequestOutput = canChooseOutput && typeof mediaDevices?.selectAudioOutput === 'function'
const inputs = ref<MediaDeviceInfo[]>([])
const outputs = ref<MediaDeviceInfo[]>([])
const showDevicePicker = ref(false)
const deviceKind = ref<'input' | 'output'>('input')
const requestingAccess = ref(false)
const deviceError = ref('')
const deviceNotice = ref('')
const recordingUrl = ref('')
const seconds = ref(0)
const player = ref<InstanceType<typeof AudioPlayer>>()
let disposed = false
let deviceRevision = 0
let timer: ReturnType<typeof setInterval> | undefined
let startedAt = 0

const { phase, error, start, release, cancel } = useHoldRecorder((audio) => {
  if (disposed) return
  clearRecording()
  recordingUrl.value = URL.createObjectURL(audio)
})

const busy = computed(() => requestingAccess.value || phase.value !== 'idle')
const hasLabels = computed(() => inputs.value.some((device) => !!device.label))
const inputMissing = computed(() => settings.inputDeviceId && !inputs.value.some((device) => device.deviceId === settings.inputDeviceId))
const outputMissing = computed(() => settings.outputDeviceId && !outputs.value.some((device) => device.deviceId === settings.outputDeviceId))
type DeviceAction = ActionSheetAction & { deviceId: string }

const inputActions = computed<DeviceAction[]>(() => [
  { name: 'Системный микрофон', deviceId: '' },
  ...(inputMissing.value ? [{ name: 'Ранее выбранный микрофон (недоступен)', deviceId: settings.inputDeviceId, disabled: true }] : []),
  ...inputs.value.map((device, index) => ({ name: device.label || `Микрофон ${index + 1}`, deviceId: device.deviceId })),
])
const outputActions = computed<DeviceAction[]>(() => [
  { name: 'Системное устройство вывода', deviceId: '' },
  ...(outputMissing.value ? [{ name: 'Ранее выбранное устройство (недоступно)', deviceId: settings.outputDeviceId, disabled: true }] : []),
  ...outputs.value.map((device, index) => ({ name: device.label || `Устройство вывода ${index + 1}`, deviceId: device.deviceId })),
])
const deviceActions = computed(() => {
  const isInput = deviceKind.value === 'input'
  const selectedId = isInput ? settings.inputDeviceId : settings.outputDeviceId
  return (isInput ? inputActions.value : outputActions.value).map((action) => ({
    ...action,
    color: action.deviceId === selectedId ? 'var(--van-primary-color)' : undefined,
  }))
})
const duration = computed(() => `${Math.floor(seconds.value / 60)}:${String(seconds.value % 60).padStart(2, '0')}`)
const status = computed(() => {
  if (phase.value === 'permission') return 'Разрешите доступ к микрофону в окне браузера.'
  if (phase.value === 'recording') return 'Идёт запись. Скажите несколько слов и нажмите «Остановить запись».'
  if (phase.value === 'finishing') return 'Завершаем запись…'
  return recordingUrl.value ? 'Запись готова. Нажмите кнопку воспроизведения, чтобы прослушать свой голос.' : 'Запишите короткую фразу, чтобы проверить микрофон и громкость в наушниках.'
})

function openDevicePicker(kind: 'input' | 'output') {
  if (busy.value || (kind === 'input' ? !canRecord : !canChooseOutput)) return
  deviceKind.value = kind
  showDevicePicker.value = true
}

function selectDevice(action: DeviceAction) {
  if (busy.value || action.disabled) return
  if (deviceKind.value === 'input' && canRecord) settings.inputDeviceId = action.deviceId
  else if (deviceKind.value === 'output' && canChooseOutput) settings.outputDeviceId = action.deviceId
}

function clearRecording() {
  player.value?.pause()
  if (recordingUrl.value) URL.revokeObjectURL(recordingUrl.value)
  recordingUrl.value = ''
}

function deleteRecording() {
  clearRecording()
  seconds.value = 0
}

async function refreshDevices(checkSelection = false) {
  if (!mediaDevices?.enumerateDevices) return
  const revision = ++deviceRevision
  try {
    const devices = await mediaDevices.enumerateDevices()
    if (disposed || revision !== deviceRevision) return
    inputs.value = devices.filter((device) => device.kind === 'audioinput' && device.deviceId && device.deviceId !== 'default')
    outputs.value = devices.filter((device) => device.kind === 'audiooutput' && device.deviceId && device.deviceId !== 'default')
    // До разрешения браузер может скрывать устройства: такой список не сбрасывает сохранённый выбор.
    if (!checkSelection || !devices.some((device) => device.label)) return
    const notices: string[] = []
    if (inputMissing.value) {
      cancel()
      settings.inputDeviceId = ''
      notices.push('Выбранный микрофон отключён. Используется системный микрофон.')
    }
    if (outputMissing.value && canChooseOutput) {
      player.value?.pause()
      settings.outputDeviceId = ''
      notices.push('Выбранные наушники или динамики отключены. Выбрано системное устройство вывода.')
    }
    deviceNotice.value = notices.join(' ')
  } catch {
    if (!disposed && revision === deviceRevision) deviceError.value = 'Не удалось получить список устройств. Попробуйте обновить его ещё раз.'
  }
}

async function enableMicrophone() {
  if (busy.value || !mediaDevices?.getUserMedia) return
  requestingAccess.value = true
  deviceError.value = ''
  try {
    const stream = await mediaDevices.getUserMedia({ audio: true })
    // Для списка устройств достаточно разрешения; микрофон между записями выключен.
    stream.getTracks().forEach((track) => track.stop())
    if (!disposed) await refreshDevices(true)
  } catch (cause) {
    if (!disposed) deviceError.value = microphoneError(cause)
  } finally {
    requestingAccess.value = false
  }
}

async function chooseOutput() {
  if (busy.value || !mediaDevices?.selectAudioOutput) return
  requestingAccess.value = true
  deviceError.value = ''
  player.value?.pause()
  try {
    const device = await mediaDevices.selectAudioOutput({ deviceId: settings.outputDeviceId })
    if (disposed) return
    settings.outputDeviceId = device.deviceId
    await refreshDevices()
  } catch {
    if (!disposed) deviceError.value = 'Устройство вывода не выбрано. Разрешите доступ к наушникам или динамикам и попробуйте ещё раз.'
  } finally {
    requestingAccess.value = false
  }
}

function beginRecording() {
  if (busy.value) return
  player.value?.pause()
  deviceError.value = ''
  seconds.value = 0
  void start('audio-test')
}

watch(phase, (value) => {
  clearInterval(timer)
  if (value !== 'recording') return
  clearRecording()
  startedAt = Date.now()
  void refreshDevices(true)
  timer = setInterval(() => {
    seconds.value = Math.min(60, Math.floor((Date.now() - startedAt) / 1000))
    if (seconds.value >= 60) release('audio-test')
  }, 200)
})

function devicesChanged() {
  void refreshDevices(true)
}

function visibilityChanged() {
  if (!document.hidden) return
  if (phase.value === 'recording') release('audio-test')
  else if (phase.value === 'permission') cancel()
  player.value?.pause()
}

function stop() {
  cancel()
  player.value?.pause()
  clearInterval(timer)
}

onMounted(() => {
  void refreshDevices()
  mediaDevices?.addEventListener('devicechange', devicesChanged)
  document.addEventListener('visibilitychange', visibilityChanged)
})
onBeforeRouteLeave(stop)
onBeforeUnmount(() => {
  disposed = true
  stop()
  clearRecording()
  mediaDevices?.removeEventListener('devicechange', devicesChanged)
  document.removeEventListener('visibilitychange', visibilityChanged)
})
</script>

<template>
  <main class="app-content audio-settings-page">
    <AppHeader :title="title ?? 'AnLang'" :back-to="backTo" class="audio-settings-header" />
    <p class="block text-color-gray">Выберите устройства и проверьте, как звучит ваш голос.</p>

    <h2 class="section-title">Устройства</h2>
    <van-cell-group inset>
      <van-cell
        tag="button" type="button" class="audio-device-cell" title="Микрофон"
        :is-link="canRecord && !busy" :disabled="!canRecord || busy" aria-haspopup="dialog" @click="openDevicePicker('input')"
      />
      <van-cell
        tag="button" type="button" class="audio-device-cell" title="Наушники или динамики"
        :is-link="canChooseOutput && !busy" :disabled="!canChooseOutput || busy" aria-haspopup="dialog" @click="openDevicePicker('output')"
      />
    </van-cell-group>

    <van-action-sheet
      v-model:show="showDevicePicker" :actions="deviceActions" :title="deviceKind === 'input' ? 'Выберите микрофон' : 'Выберите наушники или динамики'"
      cancel-text="Отмена" close-on-click-action @select="selectDevice"
    />

    <section class="block audio-device-actions">
      <p v-if="!canRecord" class="audio-error" role="alert">Запись недоступна. Откройте страницу по HTTPS или на localhost в браузере с поддержкой микрофона.</p>
      <template v-else>
        <p v-if="!hasLabels" class="audio-hint">Разрешите доступ к микрофону, чтобы увидеть названия доступных устройств.</p>
        <van-button block plain :disabled="busy" :loading="requestingAccess" @click="enableMicrophone">
          {{ hasLabels ? 'Обновить список устройств' : 'Разрешить доступ к микрофону' }}
        </van-button>
      </template>
      <van-button v-if="canRequestOutput" block plain :disabled="busy" @click="chooseOutput">Выбрать устройство вывода в браузере</van-button>
      <p v-if="!canChooseOutput" class="audio-hint">Этот браузер не поддерживает выбор устройства вывода. Выберите наушники или динамики в настройках звука вашей системы.</p>
      <p v-else-if="!outputs.length && !canRequestOutput" class="audio-hint">Если наушники или динамики не появились после разрешения доступа к микрофону, выберите их в настройках звука вашей системы.</p>
      <p v-if="deviceError" class="audio-error" role="alert">{{ deviceError }}</p>
      <p v-if="deviceNotice" class="audio-hint" role="status">{{ deviceNotice }}</p>
    </section>

    <h2 class="section-title">Проверка голоса</h2>
    <section class="block audio-test">
      <p class="audio-test-status" role="status">{{ status }}</p>
      <div class="audio-test-duration" :class="{ 'audio-test-recording': phase === 'recording' }" aria-label="Длительность записи">{{ duration }}</div>
      <van-button v-if="phase === 'recording'" block type="danger" @click="release('audio-test')">Остановить запись</van-button>
      <van-button v-else-if="phase === 'permission'" block plain @click="cancel">Отменить запись</van-button>
      <van-button v-else block type="primary" :disabled="!canRecord || busy" :loading="phase === 'finishing'" @click="beginRecording">
        {{ recordingUrl ? 'Записать ещё раз' : 'Записать голос' }}
      </van-button>
      <p v-if="error" class="audio-error" role="alert">{{ error }}</p>
      <AudioPlayer ref="player" :src="recordingUrl || undefined" :disabled="busy" label="Прослушать пробную запись" preload="metadata" />
      <van-button v-if="recordingUrl" block plain :disabled="busy" @click="deleteRecording">Удалить запись</van-button>
      <p class="audio-hint">До 1 минуты. Пробная запись не отправляется на сервер и удаляется при выходе со страницы.</p>
    </section>
  </main>
</template>

<style scoped>
.audio-settings-page { padding-bottom: 16px; }
.audio-settings-header { position: sticky; top: 0; padding-top: 0; }
.audio-settings-page > p { line-height: 1.6; }
.audio-device-cell { border: 0; text-align: left; }
.audio-device-cell:focus-visible { outline: 3px solid var(--van-primary-color); outline-offset: -3px; }
.audio-device-cell:disabled { opacity: .5; }
.audio-device-actions, .audio-test { display: grid; gap: 12px; }
.audio-hint, .audio-test-status, .audio-error { margin: 0; line-height: 1.6; }
.audio-hint { font-size: 13px; color: var(--van-text-color-2); }
.audio-error { color: var(--van-danger-color); }
.audio-test { padding: 20px; border-radius: 16px; background: var(--app-surface-background); }
.audio-test-status { text-align: center; }
.audio-test-duration { text-align: center; font-size: 36px; font-variant-numeric: tabular-nums; }
.audio-test-recording { color: var(--van-danger-color); }
</style>
