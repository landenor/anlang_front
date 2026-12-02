import { request } from './http'

export type LearningLanguage = 'en' | 'de' | 'fr' | 'es' | 'it' | 'zh' | 'ja'
export type LearningLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export interface LearningSummary {
  userMessageCount: number
  correctionCount: number
  review: string
  recommendations: string[]
}

export interface LearningChat {
  id: string
  language: LearningLanguage
  level: LearningLevel
  topic: string | null
  status: 'active' | 'completed'
  createdAt: string
  updatedAt: string
  completedAt: string | null
  summary: LearningSummary | null
}

export interface LearningCorrection {
  type: 'grammar' | 'vocabulary'
  original: string
  corrected: string
  explanation: string
}

export interface LearningMessage {
  id: string
  sequence: number
  role: 'user' | 'assistant'
  text: string
  correctedText: string | null
  corrections: LearningCorrection[]
  audioUrl: string
  audioUrlExpiresAt: string
  audioContentType: string
  createdAt: string
}

export interface CreatedLearningChat {
  chat: LearningChat
  firstMessage: LearningMessage
}

const endpoint = '/api/learning/chats'

export const learningApi = {
  create(language: LearningLanguage, level: LearningLevel, topic: string) {
    return request<CreatedLearningChat>(endpoint, {
      method: 'POST', body: { language, level, topic: topic.trim() || null },
    })
  },
  list(page = 1) {
    return request<{ chats: LearningChat[]; hasMore: boolean }>(`${endpoint}?page=${page}&pageSize=20`)
  },
  get(chatId: string) {
    return request<LearningChat>(`${endpoint}/${encodeURIComponent(chatId)}`)
  },
  messages(chatId: string) {
    return request<{ chatId: string; messages: LearningMessage[] }>(`${endpoint}/${encodeURIComponent(chatId)}/messages`)
  },
  audio(chatId: string, audio: Blob, messageId?: string) {
    const body = new FormData()
    const extension = audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm'
    body.append('audio', audio, `message.${extension}`)
    if (messageId) body.append('messageId', messageId)
    return request<{ userMessage: LearningMessage; assistantMessage: LearningMessage }>(
      `${endpoint}/${encodeURIComponent(chatId)}/audio`, { method: 'POST', body },
    )
  },
  complete(chatId: string) {
    return request<LearningSummary>(`${endpoint}/${encodeURIComponent(chatId)}/complete`, { method: 'POST' })
  },
}
