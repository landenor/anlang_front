import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { CreatedLearningChat, LearningSection } from '../api/learning'

export const useLearningStore = defineStore('learning', () => {
  const creating = ref(false)
  // Передаём приветствие созданному чату один раз для автоматической озвучки.
  const createdChat = shallowRef<{ result: CreatedLearningChat; section: LearningSection }>()

  function takeCreatedChat(chatId: string, sectionId: string) {
    const initial = createdChat.value
    createdChat.value = undefined
    if (initial?.result.chat.id === chatId.toLowerCase() && initial.section.id === sectionId.toLowerCase()) return initial
  }

  return { creating, createdChat, takeCreatedChat }
})
