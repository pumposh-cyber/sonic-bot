'use client'
import { useState, useRef, useEffect } from 'react'
import { useChat } from '@ai-sdk/react'
import { ChatMessage } from './ChatMessage'

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [inputVal, setInputVal] = useState('')
  const { messages, sendMessage, status } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)
  const isLoading = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const transcript = messages
    .map(m => {
      const text = m.parts.filter((p): p is { type: 'text'; text: string } => p.type === 'text').map(p => p.text).join('')
      return `${m.role === 'user' ? 'User' : 'Bot'}: ${text}`
    })
    .join('\n')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!inputVal.trim() || isLoading) return
    sendMessage({ text: inputVal })
    setInputVal('')
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="flex flex-col w-80 h-[480px] rounded-2xl shadow-2xl border border-gray-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between bg-[#0a2e6e] px-4 py-3">
            <span className="text-sm font-bold text-white">SonicWall Support</span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="text-white hover:text-blue-200 text-lg leading-none"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {messages.length === 0 && (
              <p className="text-center text-xs text-gray-400 mt-4">
                Hi! Ask me anything about SonicWall products.
              </p>
            )}
            {messages.map(m => (
              <ChatMessage
                key={m.id}
                message={m}
                transcript={transcript}
                onSubmitted={() => {}}
              />
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-lg bg-gray-100 px-3 py-2 text-xs text-gray-500 animate-pulse">
                  Thinking…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t px-3 py-2 flex gap-2">
            <input
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              placeholder="Ask…"
              disabled={isLoading}
              className="flex-1 rounded border border-gray-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#0a2e6e]"
            />
            <button
              type="submit"
              disabled={isLoading || !inputVal.trim()}
              className="rounded bg-[#0a2e6e] px-3 py-1.5 text-xs text-white hover:bg-[#0d3d8f] disabled:opacity-50"
            >
              ↑
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(o => !o)}
        aria-label="Open support chat"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0a2e6e] text-2xl text-white shadow-lg hover:bg-[#0d3d8f]"
      >
        💬
      </button>
    </div>
  )
}
