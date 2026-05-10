'use client'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useRef, useEffect, useState, useMemo } from 'react'
import { ChatMessage } from './ChatMessage'

const DEMO_QUESTIONS = [
  {
    icon: '🔄',
    label: 'Factory reset',
    question: 'How do I factory reset a SonicWall TZ370?',
  },
  {
    icon: '🔒',
    label: 'SSL VPN down after firmware update',
    question: 'SSL VPN certificate error after firmware upgrade — NetExtender users can\'t connect',
  },
  {
    icon: '🌐',
    label: 'Set up site-to-site VPN',
    question: 'How do I configure a site-to-site IPSec VPN on SonicWall?',
  },
  {
    icon: '🚨',
    label: 'Show escalation (no answer in docs)',
    question: 'My SonicWall shows error code E106 — what does that mean?',
  },
]

const MODELS = [
  { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini' },
  { id: 'openai/gpt-4o', label: 'GPT-4o' },
  { id: 'anthropic/claude-3.5-sonnet', label: 'Claude Sonnet' },
  { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B' },
]

export function ChatApp() {
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id)
  const modelRef = useRef(selectedModel)

  useEffect(() => {
    modelRef.current = selectedModel
  }, [selectedModel])

  const transport = useMemo(
    () => new DefaultChatTransport({ api: '/api/chat', body: () => ({ model: modelRef.current }) }),
    []
  )

  const { messages, status, sendMessage } = useChat({ transport })
  const bottomRef = useRef<HTMLDivElement>(null)
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const isLoading = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const transcript = messages
    .map(m => {
      const text = m.parts.filter((p): p is { type: 'text'; text: string } => p.type === 'text').map(p => p.text).join('')
      return `${m.role === 'user' ? 'User' : 'Bot'}: ${text}`
    })
    .join('\n')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || isLoading || submitted) return
    sendMessage({ text: input.trim() })
    setInput('')
  }

  const currentModel = MODELS.find(m => m.id === selectedModel)

  return (
    <div className="flex h-screen flex-col bg-white">
      <div className="flex items-center justify-between bg-[#0a2e6e] px-6 py-4">
        <span className="text-lg font-bold text-white">SonicWall AI Support</span>
        <select
          value={selectedModel}
          onChange={e => setSelectedModel(e.target.value)}
          className="rounded bg-[#0d3d8f] px-3 py-1 text-xs text-white border border-blue-400 focus:outline-none cursor-pointer"
        >
          {MODELS.map(m => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="mt-8 flex flex-col items-center gap-5">
            <p className="text-sm text-gray-400">Ask me anything about SonicWall products — or try one of these:</p>
            <div className="grid grid-cols-1 gap-2 w-full max-w-lg">
              {DEMO_QUESTIONS.map(q => (
                <button
                  key={q.label}
                  onClick={() => { sendMessage({ text: q.question }) }}
                  disabled={isLoading}
                  className="flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-left hover:border-[#0a2e6e] hover:bg-blue-50 transition-colors disabled:opacity-50"
                >
                  <span className="text-lg leading-none">{q.icon}</span>
                  <div>
                    <p className="text-xs font-semibold text-[#0a2e6e]">{q.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{q.question}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map(m => (
          <ChatMessage
            key={m.id}
            message={m}
            transcript={transcript}
            onSubmitted={() => setSubmitted(true)}
          />
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-500 animate-pulse">
              Thinking…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-gray-200 px-6 py-4 flex gap-3">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about your SonicWall product…"
          disabled={isLoading || submitted}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a2e6e]"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim() || submitted}
          className="rounded-lg bg-[#0a2e6e] px-5 py-2 text-sm text-white hover:bg-[#0d3d8f] disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  )
}
