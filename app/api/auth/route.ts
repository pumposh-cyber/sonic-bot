import { NextResponse } from 'next/server'

function expectedToken(pw: string) {
  return Buffer.from(`demo:${pw}`).toString('base64url')
}

export async function POST(req: Request) {
  const { password } = await req.json()
  const demoPw = process.env.DEMO_PASSWORD

  if (!demoPw || password !== demoPw) {
    return NextResponse.json({ error: 'Wrong password' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set('demo_token', expectedToken(demoPw), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 1 week
    path: '/',
  })
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.delete('demo_token')
  return res
}
