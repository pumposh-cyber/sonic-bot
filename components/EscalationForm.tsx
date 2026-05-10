'use client'
import { useState } from 'react'
import type { TicketRequest } from '@/lib/types'

type Props = {
  summary: string
  product: string
  transcript: string
  onSubmitted: () => void
}

export function EscalationForm({ summary, product, transcript, onSubmitted }: Props) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [description, setDescription] = useState(summary)
  const [productVal, setProductVal] = useState(product)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const body: TicketRequest = { name, email, product: productVal, description, transcript }
    await fetch('/api/ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    setLoading(false)
    setSubmitted(true)
    onSubmitted()
  }

  if (submitted) {
    return (
      <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800">
        ✓ Ticket submitted — you'll hear back within 24 hours.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3 text-sm">
      <p className="font-semibold text-red-800">I couldn't find a confident answer. Let me connect you with support.</p>
      <input
        required
        placeholder="Your name"
        value={name}
        onChange={e => setName(e.target.value)}
        className="w-full rounded border border-gray-300 px-3 py-2"
      />
      <input
        required
        type="email"
        placeholder="Your email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        className="w-full rounded border border-gray-300 px-3 py-2"
      />
      <input
        required
        placeholder="Product"
        value={productVal}
        onChange={e => setProductVal(e.target.value)}
        className="w-full rounded border border-gray-300 px-3 py-2"
      />
      <textarea
        required
        rows={3}
        value={description}
        onChange={e => setDescription(e.target.value)}
        className="w-full rounded border border-gray-300 px-3 py-2"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded bg-[#0a2e6e] px-4 py-2 text-white hover:bg-[#0d3d8f] disabled:opacity-50"
      >
        {loading ? 'Sending…' : 'Send to Support →'}
      </button>
    </form>
  )
}
