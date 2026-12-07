import { request } from './http'

export type TalkingLanguage = 'en' | 'de' | 'fr' | 'es' | 'it' | 'zh' | 'ja'
export type TalkingLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export interface TalkingSummary {
  userMessageCount: number
  correctionCount: number
  review: string
  recommendations: string[]
}

export interface TalkingChat {
  id: string
  language: TalkingLanguage
  level: TalkingLevel
  topic: string | null
  status: 'active' | 'completed'
  createdAt: string
  updatedAt: string
  completedAt: string | null
  summary: TalkingSummary | null
}

export interface TalkingCorrection {
  type: 'grammar' | 'vocabulary'
  original: string
  corrected: string
  explanation: string
}

export interface TalkingMessage {
  id: string
  sequence: number
  role: 'user' | 'assistant'
  text: string
  correctedText: string | null
  corrections: TalkingCorrection[]
  audioUrl: string
  audioUrlExpiresAt: string
  audioContentType: string
  createdAt: string
}

export interface CreatedTalkingChat {
  chat: TalkingChat
  firstMessage: TalkingMessage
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
    return request<{ chatId: string; messages: TalkingMessage[] }>(`${endpoint}/${encodeURIComponent(chatId)}/messages`)
  },
  audio(chatId: string, audio: Blob, messageId?: string) {
    const body = new FormData()
    const extension = audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm'
    body.append('audio', audio, `message.${extension}`)
    if (messageId) body.append('messageId', messageId)
    return request<{ userMessage: TalkingMessage; assistantMessage: TalkingMessage }>(
      `${endpoint}/${encodeURIComponent(chatId)}/audio`, { method: 'POST', body },
    )
  },
  complete(chatId: string) {
    return request<TalkingSummary>(`${endpoint}/${encodeURIComponent(chatId)}/complete`, { method: 'POST' })
  },
}
