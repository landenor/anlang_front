export interface ConversationCorrection {
  type: 'grammar' | 'vocabulary'
  original: string
  corrected: string
  explanation: string
}

export interface ConversationMessage {
  id: string
  sequence: number
  role: 'user' | 'assistant'
  text: string
  correctedText: string | null
  corrections: ConversationCorrection[]
  audioUrl: string
  audioUrlExpiresAt: string
  audioContentType: string
  createdAt: string
}

export interface ConversationSummary {
  userMessageCount: number
  correctionCount: number
  review: string
  recommendations: string[]
}

export interface ConversationDetails {
  language: string
  level?: string
  topic: string | null
  status: 'active' | 'completed'
  summary?: ConversationSummary | null
}

export interface ConversationHistory {
  chatId: string
  messages: ConversationMessage[]
}

export interface ConversationReply {
  userMessage: ConversationMessage
  assistantMessage: ConversationMessage
}

export interface ConversationSource {
  get: (chatId: string) => Promise<ConversationDetails>
  messages: (chatId: string) => Promise<ConversationHistory>
  audio: (chatId: string, audio: Blob, messageId?: string) => Promise<ConversationReply>
  complete?: (chatId: string) => Promise<ConversationSummary>
}

export function messageAudioForm(audio: Blob, messageId?: string) {
  const body = new FormData()
  const extension = audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm'
  body.append('audio', audio, `message.${extension}`)
  if (messageId) body.append('messageId', messageId)
  return body
}
