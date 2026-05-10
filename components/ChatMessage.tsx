'use client'
import type { UIMessage } from 'ai'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { EscalationForm } from './EscalationForm'

type Props = {
  message: UIMessage
  transcript: string
  onSubmitted: () => void
}

type EscalationOutput = {
  action: 'escalate'
  summary?: string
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
        if (output.action === 'escalate') {
          return output
        }
      }
    }
  }
  return null
}

export function ChatMessage({ message, transcript, onSubmitted }: Props) {
  const isUser = message.role === 'user'

  if (!isUser) {
    const escalation = findEscalation(message)
    if (escalation) {
      return (
        <div className="flex justify-start">
          <div className="max-w-[80%]">
            <EscalationForm
              summary={escalation.summary ?? ''}
              product=""
              transcript={transcript}
              onSubmitted={onSubmitted}
            />
          </div>
        </div>
      )
    }
  }

  const textContent = message.parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map(p => p.text)
    .join('')

  if (!textContent) return null

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl bg-[#0a2e6e] px-4 py-3 text-sm text-white">
          {textContent}
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[80%] rounded-2xl bg-gray-50 border border-gray-100 px-5 py-4 text-sm text-gray-900 shadow-sm prose prose-sm prose-blue max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => <h1 className="text-base font-bold text-[#0a2e6e] mb-2 mt-1">{children}</h1>,
            h2: ({ children }) => <h2 className="text-sm font-bold text-[#0a2e6e] mb-1 mt-3">{children}</h2>,
            h3: ({ children }) => <h3 className="text-sm font-semibold text-gray-800 mb-1 mt-2">{children}</h3>,
            strong: ({ children }) => <strong className="font-semibold text-[#0a2e6e]">{children}</strong>,
            code: ({ children }) => (
              <code className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-xs font-mono border border-blue-100">
                {children}
              </code>
            ),
            pre: ({ children }) => (
              <pre className="bg-gray-900 text-gray-100 rounded-lg p-3 overflow-x-auto text-xs my-2">
                {children}
              </pre>
            ),
            ol: ({ children }) => <ol className="list-decimal list-outside ml-4 space-y-1 my-2">{children}</ol>,
            ul: ({ children }) => <ul className="list-disc list-outside ml-4 space-y-1 my-2">{children}</ul>,
            li: ({ children }) => <li className="leading-relaxed">{children}</li>,
            p: ({ children }) => <p className="mb-2 leading-relaxed last:mb-0">{children}</p>,
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800 break-all">
                {children}
              </a>
            ),
            blockquote: ({ children }) => (
              <blockquote className="border-l-4 border-blue-200 pl-3 text-gray-600 italic my-2">
                {children}
              </blockquote>
            ),
          }}
        >
          {textContent}
        </ReactMarkdown>
      </div>
    </div>
  )
}
