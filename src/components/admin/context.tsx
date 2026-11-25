'use client'

import { createContext, useContext } from 'react'

export interface AdminSession {
  id: string
  email: string
  name: string
  role: string
  roleLabel: string
  permissions: string[]
  mfaEnabled: boolean
  mustChangePw: boolean
}

export interface AdminSessionValue {
  admin: AdminSession
  /** Request the shell to end the session and return to the login screen. */
  signOut: () => void
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null)

export const AdminSessionProvider = AdminSessionContext.Provider

export function useAdminSession(): AdminSessionValue {
  const ctx = useContext(AdminSessionContext)
  if (!ctx) {
    throw new Error('useAdminSession must be used inside the admin shell')
  }
  return ctx
}
