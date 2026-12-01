import { NextRequest } from 'next/server'
import { ok, fail, guard, securityEvent } from '@/lib/api'

/**
 * SECURITY: the previous implementation accepted {email, password} with NO
 * verification, which let anyone take over any account knowing just the email
 * address. Until a real token-based reset flow (email/OTP delivery) ships,
 * this endpoint refuses to change passwords and points users to support.
 */
export async function POST(req: NextRequest) {
  const limited = guard('reset-password', 5, 10 * 60 * 1000, req)
  if (limited) {
    await securityEvent('RATE_LIMIT', 'MEDIUM', 'Password reset rate limited')
    return limited
  }

  await securityEvent('PASSWORD_RESET_DISABLED', 'MEDIUM', 'Reset attempt on tokenless flow')

  return fail(
    'Password reset by email alone is disabled for your security. Email support@qrsafe.in from your registered address and our team will verify and help you regain access.',
    501,
  )
}
