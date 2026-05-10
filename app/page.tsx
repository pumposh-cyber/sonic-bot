import Link from 'next/link'
import { ChatWidget } from '@/components/ChatWidget'

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 p-12">
      <h1 className="text-3xl font-bold text-[#0a2e6e] mb-4">SonicWall Support Agent — Demo</h1>
      <p className="text-gray-600 mb-8">
        This page demonstrates the embedded chat widget. The floating bubble is live in the
        bottom-right corner.
      </p>
      <Link
        href="/app"
        className="inline-block rounded-lg bg-[#0a2e6e] px-6 py-3 text-white hover:bg-[#0d3d8f]"
      >
        Open Full-Page Chat →
      </Link>
      <ChatWidget />
    </main>
  )
}
