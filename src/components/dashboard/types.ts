'use client'

/** All customer dashboard sub-views (state-driven, no routes). */
export type ActiveView =
  | 'dashboard'
  | 'qrs'
  | 'qr-detail'
  | 'items'
  | 'collections'
  | 'family'
  | 'emergency'
  | 'scans'
  | 'lost-found'
  | 'case-detail'
  | 'recovery'
  | 'messages'
  | 'notifications'
  | 'privacy'
  | 'security'
  | 'settings'
  | 'orders'
  | 'support'
  | 'insights'

/** Navigation contract handed to every view. */
export interface DashboardNav {
  go: (view: ActiveView) => void
  openQr: (id: string) => void
  openCase: (id: string) => void
  /** Jump to the QR list with the create dialog open. */
  createQr: () => void
  /** Jump to items with the add-item dialog open. */
  addItem: () => void
  /** Jump to family with the add-member dialog open. */
  addFamilyMember: () => void
  /** Jump to emergency profiles with the create dialog open. */
  createEmergencyProfile: () => void
}

/** Sidebar section -> entries. */
export interface NavEntry {
  id: ActiveView
  label: string
}

export interface NavSection {
  title: string
  entries: NavEntry[]
}
