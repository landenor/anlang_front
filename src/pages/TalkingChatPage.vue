<script setup lang="ts">
import { talkingApi } from '../api/talking'
import ConversationChat from '../components/ConversationChat.vue'
import { useTalkingStore } from '../stores/talking'

const props = defineProps<{ chatId: string }>()
const initialChat = useTalkingStore().takeCreatedChat(props.chatId)
</script>

<template>
  <ConversationChat
    :chat-id="chatId" :source="talkingApi" :initial-chat="initialChat"
    back-to="/talking" back-label="К списку разговоров"
  />
</template>
