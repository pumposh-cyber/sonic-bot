import { streamText, stepCountIs } from 'ai'
import { createOpenAI } from '@ai-sdk/openai'
import { SYSTEM_PROMPT, tools } from '@/lib/agent'
import { shouldSample, buildConversationLog, logConversation } from '@/lib/online-evals'

const openrouter = createOpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
})

const model = process.env.OPENROUTER_MODEL ?? 'meta-llama/llama-3.3-70b-instruct'

export async function POST(req: Request) {
  const { messages } = await req.json()
  const start = Date.now()

  const result = streamText({
    model: openrouter.chat(model),
    system: SYSTEM_PROMPT,
    messages,
    tools,
    stopWhen: stepCountIs(5),
    onFinish: async ({ text, toolCalls }) => {
      if (shouldSample(10)) {
        const escalated = toolCalls?.some((t: any) => t.toolName === 'escalate_to_support') ?? false
        const log = buildConversationLog(
          [...messages, { role: 'assistant', content: text }],
          escalated,
          Date.now() - start
        )
        await logConversation(log)
      }
    },
  })

  return result.toUIMessageStreamResponse()
}
