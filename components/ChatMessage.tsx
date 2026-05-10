'use client'
import type { UIMessage } from 'ai'
import { EscalationForm } from './EscalationForm'

type Props = {
  message: UIMessage
  transcript: string
  onSubmitted: () => void
}

type EscalationOutput = {
  action: 'escalate'
  summary: string
}

function findEscalation(message: UIMessage): EscalationOutput | null {
  for (const part of message.parts) {
    if (part.type === 'dynamic-tool') {
      const dynPart = part as {
        type: 'dynamic-tool'
        toolName: string
        state: string
        output?: unknown
      }
      if (
        dynPart.toolName === 'escalate_to_support' &&
        dynPart.state === 'output-available' &&
        dynPart.output != null
      ) {
        const output = dynPart.output as EscalationOutput
        if (output.action === 'escalate' && typeof output.summary === 'string') {
          return output
        }
      }
    }
  }
  return null
}

export function ChatMessage({ message, transcript, onSubmitted }: Props) {
  const isUser = message.role === 'user'

  // Check for escalation in assistant messages
  if (!isUser) {
    const escalation = findEscalation(message)
    if (escalation) {
      return (
        <div className="flex justify-start">
          <div className="max-w-[80%]">
            <EscalationForm
              summary={escalation.summary}
              product=""
              transcript={transcript}
              onSubmitted={onSubmitted}
            />
          </div>
        </div>
      )
    }
  }

  // Collect text content from parts
  const textContent = message.parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map(p => p.text)
    .join('')

  if (!textContent) {
    return null
  }

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-lg bg-[#0a2e6e] px-4 py-2 text-sm text-white">
          {textContent}
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[80%] rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-900">
        {textContent}
      </div>
    </div>
  )
}
