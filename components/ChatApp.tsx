'use client'
import { useChat } from '@ai-sdk/react'
import { useRef, useEffect, useState } from 'react'
import { ChatMessage } from './ChatMessage'

export function ChatApp() {
  const { messages, status, sendMessage } = useChat({
    api: '/api/chat',
  })
  const bottomRef = useRef<HTMLDivElement>(null)
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const isLoading = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const transcript = messages
    .map(m => `${m.role === 'user' ? 'User' : 'Bot'}: ${typeof m.content === 'string' ? m.content : ''}`)
    .join('\n')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || isLoading || submitted) return
    sendMessage({ text: input.trim() })
    setInput('')
  }

  return (
    <div className="flex h-screen flex-col bg-white">
      <div className="flex items-center justify-between bg-[#0a2e6e] px-6 py-4">
        <span className="text-lg font-bold text-white">SonicWall AI Support</span>
        <span className="text-xs text-blue-300">Powered by Llama 3.3</span>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <p className="text-center text-sm text-gray-400 mt-8">
            Ask me anything about SonicWall products.
          </p>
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
