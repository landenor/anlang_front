<script setup lang="ts">
import type { ConversationDetails, ConversationSource } from '../api/conversation'
import { learningApi, learningLanguage, type LearningSection } from '../api/learning'
import ConversationChat from '../components/ConversationChat.vue'
import { useLearningStore } from '../stores/learning'
import { getLearningSection } from '../utils/learning'

const props = defineProps<{ moduleNumber: string; sectionId: string; chatId: string }>()
const created = useLearningStore().takeCreatedChat(props.chatId, props.sectionId)
let section = created?.section

function details(section: LearningSection): ConversationDetails {
  return { language: learningLanguage, level: section.level, topic: section.topic, status: 'active' }
}

const initialChat = created && { chat: details(created.section), firstMessage: created.result.firstMessage }
const source: ConversationSource = {
  async get(chatId) {
    const [chat, currentSection] = await Promise.all([
      learningApi.get(chatId),
      section ?? getLearningSection(props.moduleNumber, props.sectionId),
    ])
    if (chat.sectionId !== currentSection.id) throw new Error('Занятие не найдено в этом разделе.')
    section = currentSection
    return details(currentSection)
  },
  messages: learningApi.messages,
  audio: learningApi.audio,
}
</script>

<template>
  <ConversationChat
    :chat-id="chatId" :source="source" :initial-chat="initialChat"
    :back-to="{ name: 'learning-section', params: { moduleNumber, sectionId } }"
    back-label="К разделу обучения"
  />
</template>
