import { messageAudioForm, type ConversationDetails, type ConversationHistory, type ConversationMessage, type ConversationReply, type ConversationSummary } from './conversation'
import { request } from './http'

export type TalkingLanguage = 'en' | 'de' | 'fr' | 'es' | 'it' | 'zh' | 'ja'
export type TalkingLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export interface TalkingChat extends ConversationDetails {
  id: string
  language: TalkingLanguage
  level: TalkingLevel
  createdAt: string
  updatedAt: string
  completedAt: string | null
  summary: ConversationSummary | null
}

export interface CreatedTalkingChat {
  chat: TalkingChat
  firstMessage: ConversationMessage
}

const endpoint = '/api/talking/chats'

export const talkingApi = {
  create(language: TalkingLanguage, level: TalkingLevel, topic: string) {
    return request<CreatedTalkingChat>(endpoint, {
      method: 'POST', body: { language, level, topic: topic.trim() || null },
    })
  },
  list(page = 1) {
    return request<{ chats: TalkingChat[]; hasMore: boolean }>(`${endpoint}?page=${page}&pageSize=20`)
  },
  get(chatId: string) {
    return request<TalkingChat>(`${endpoint}/${encodeURIComponent(chatId)}`)
  },
  messages(chatId: string) {
    return request<ConversationHistory>(`${endpoint}/${encodeURIComponent(chatId)}/messages`)
  },
  audio(chatId: string, audio: Blob, messageId?: string) {
    return request<ConversationReply>(
      `${endpoint}/${encodeURIComponent(chatId)}/audio`, { method: 'POST', body: messageAudioForm(audio, messageId) },
    )
  },
  complete(chatId: string) {
    return request<ConversationSummary>(`${endpoint}/${encodeURIComponent(chatId)}/complete`, { method: 'POST' })
  },
}
