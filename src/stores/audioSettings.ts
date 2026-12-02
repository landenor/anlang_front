import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'anlang:audio-settings'

function readSettings(): { inputDeviceId: string; outputDeviceId: string } {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (saved && typeof saved === 'object') {
      return {
        inputDeviceId: 'inputDeviceId' in saved && typeof saved.inputDeviceId === 'string' ? saved.inputDeviceId : '',
        outputDeviceId: 'outputDeviceId' in saved && typeof saved.outputDeviceId === 'string' ? saved.outputDeviceId : '',
      }
    }
  } catch {
    // Если хранилище недоступно или повреждено, используем системные устройства.
  }
  return { inputDeviceId: '', outputDeviceId: '' }
}

export const useAudioSettingsStore = defineStore('audioSettings', () => {
  const saved = readSettings()
  const inputDeviceId = ref(saved.inputDeviceId)
  const outputDeviceId = ref(saved.outputDeviceId)

  watch([inputDeviceId, outputDeviceId], ([input, output]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ inputDeviceId: input, outputDeviceId: output }))
    } catch {
      // Выбор продолжает действовать до перезагрузки страницы.
    }
  }, { flush: 'sync' })

  return { inputDeviceId, outputDeviceId }
})
