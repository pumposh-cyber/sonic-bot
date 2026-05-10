type Message = { role: 'user' | 'assistant'; content: string }

export type ConversationLog = {
  timestamp: string
  transcript: string
  escalated: boolean
  ttftMs: number
  messageCount: number
}

export function shouldSample(every: number): boolean {
  return Math.random() < 1 / every
}

export function buildConversationLog(
  messages: Message[],
  escalated: boolean,
  ttftMs: number
): ConversationLog {
  const transcript = messages
    .map(m => `${m.role === 'user' ? 'User' : 'Bot'}: ${m.content}`)
    .join('\n')

  return {
    timestamp: new Date().toISOString(),
    transcript,
    escalated,
    ttftMs,
    messageCount: messages.length,
  }
}

export async function logConversation(log: ConversationLog): Promise<void> {
  if (process.env.NODE_ENV !== 'test') {
    console.log('[online-eval]', JSON.stringify(log))
  }
}
