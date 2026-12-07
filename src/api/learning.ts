import { messageAudioForm, type ConversationHistory, type ConversationMessage, type ConversationReply } from './conversation'
import { request } from './http'

export const learningLanguage = 'en'

export interface LearningSection {
  id: string
  sectionNumber: number
  topic: string
  level: string
}

export interface LearningChat {
  id: string
  sectionId: string
  createdAt: string
  updatedAt: string
}

export interface CreatedLearningChat {
  chat: LearningChat
  firstMessage: ConversationMessage
}

const endpoint = '/api/learning'

export const learningApi = {
  sections(moduleNumber: number) {
    return request<LearningSection[]>(`${endpoint}/sections?language=${learningLanguage}&moduleNumber=${moduleNumber}`)
  },
  list(sectionId: string, page: number) {
    return request<{ chats: LearningChat[]; hasMore: boolean }>(
      `${endpoint}/sections/${encodeURIComponent(sectionId)}/chats?page=${page}&pageSize=20`,
    )
  },
  create(sectionId: string) {
    return request<CreatedLearningChat>(`${endpoint}/sections/${encodeURIComponent(sectionId)}/chats`, { method: 'POST' })
  },
  get(chatId: string) {
    return request<LearningChat>(`${endpoint}/chats/${encodeURIComponent(chatId)}`)
  },
  messages(chatId: string) {
    return request<ConversationHistory>(`${endpoint}/chats/${encodeURIComponent(chatId)}/messages`)
  },
  audio(chatId: string, audio: Blob, messageId?: string) {
    return request<ConversationReply>(
      `${endpoint}/chats/${encodeURIComponent(chatId)}/audio`, { method: 'POST', body: messageAudioForm(audio, messageId) },
    )
  },
}
