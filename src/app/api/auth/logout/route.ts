import { NextRequest, NextResponse } from 'next/server'
import { ok } from '@/lib/api'
import { revokeCustomerSession } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const raw = req.cookies.get('qrsafe_session')?.value
  if (raw) {
    await revokeCustomerSession(raw)
  }
  const res = ok({ loggedOut: true })
  res.cookies.set('qrsafe_session', '', { httpOnly: true, path: '/', maxAge: 0 })
  return res as NextResponse
}
