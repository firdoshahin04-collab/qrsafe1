import { NextRequest } from 'next/server'
import { ok } from '@/lib/api'
import { getCustomerFromReq } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const user = await getCustomerFromReq(req)
  if (!user) return ok({ user: null })
  return ok({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      language: user.language,
    },
  })
}
