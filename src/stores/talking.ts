import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import type { CreatedTalkingChat, TalkingLanguage, TalkingLevel } from '../api/talking'
import { talkingLanguages, talkingLevels } from '../utils/talking'

const STORAGE_KEY = 'anlang:talking-settings'
const LEGACY_STORAGE_KEY = 'anlang:learning-settings'

function readSettings(): { language: TalkingLanguage; level: TalkingLevel } {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY) ?? 'null')
    if (saved && typeof saved === 'object' && 'language' in saved && 'level' in saved) {
      const language = talkingLanguages.find((item) => item.code === saved.language)?.code
      const level = talkingLevels.find((item) => item.code === saved.level)?.code
      if (language && level) return { language, level }
    }
  } catch {
    // При недоступном или повреждённом хранилище используем начальные настройки.
  }
  return { language: 'en', level: 'A1' }
}

export const useTalkingStore = defineStore('talking', () => {
  const saved = readSettings()
  const language = ref(saved.language)
  const level = ref(saved.level)
  const creating = ref(false)
  // Передаём приветствие новой странице один раз, без сохранения истории в браузере.
  const createdChat = shallowRef<CreatedTalkingChat | null>(null)

  watch([language, level], ([nextLanguage, nextLevel]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ language: nextLanguage, level: nextLevel }))
    } catch {
      // Выбор продолжает действовать до перезагрузки страницы.
    }
  }, { flush: 'sync', immediate: true })

  function takeCreatedChat(id: string) {
    const result = createdChat.value
    createdChat.value = null
    return result?.chat.id === id ? result : null
  }

  return { language, level, creating, createdChat, takeCreatedChat }
})
