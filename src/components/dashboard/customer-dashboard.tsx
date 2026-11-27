'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { DashboardShell } from './shell'
import { useAppStore } from '@/store/app-store'
import type { ActiveView, DashboardNav } from './types'

import OverviewView from './views/overview'
import QrsView from './views/qrs'
import QrDetailView from './views/qr-detail'
import ItemsView from './views/items'
import CollectionsView from './views/collections'
import FamilyView from './views/family'
import EmergencyView from './views/emergency'
import ScansView from './views/scans'
import LostFoundView from './views/lost-found'
import CaseDetailView from './views/case-detail'
import RecoveryView from './views/recovery'
import MessagesView from './views/messages'
import NotificationsView from './views/notifications'
import PrivacyView from './views/privacy'
import SecurityView from './views/security'
import SettingsView from './views/settings'
import OrdersView from './views/orders'
import SupportView from './views/support'
import InsightsView from './views/insights'

export default function CustomerDashboard() {
  // Deep-link from the marketing navbar (e.g. "QR identities", "Items", "Orders"):
  // seed the initial section from the pending value captured before mount.
  const [active, setActive] = useState<ActiveView>(() => {
    const pending = useAppStore.getState().pendingDashboardView
    return (pending as ActiveView) || 'dashboard'
  })
  useEffect(() => {
    useAppStore.setState({ pendingDashboardView: null })
  }, [])
  const [qrDetailId, setQrDetailId] = useState<string | null>(null)
  const [caseDetailId, setCaseDetailId] = useState<string | null>(null)
  const [qrsQuery, setQrsQuery] = useState('')
  const [qrsAction, setQrsAction] = useState<'create' | undefined>(undefined)
  const [itemsAction, setItemsAction] = useState<'add' | undefined>(undefined)
  const [familyAction, setFamilyAction] = useState<'add' | undefined>(undefined)
  const [emergencyAction, setEmergencyAction] = useState<'create' | undefined>(undefined)

  const scrollTop = useCallback(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
  }, [])

  const go = useCallback(
    (view: ActiveView) => {
      if (view !== 'qr-detail') setQrDetailId(null)
      if (view !== 'case-detail') setCaseDetailId(null)
      if (view === 'qrs') setQrsAction(undefined)
      if (view === 'items') setItemsAction(undefined)
      if (view === 'family') setFamilyAction(undefined)
      if (view === 'emergency') setEmergencyAction(undefined)
      setActive(view)
      scrollTop()
    },
    [scrollTop],
  )

  const nav = useMemo<DashboardNav>(
    () => ({
      go,
      openQr: (id: string) => {
        setQrDetailId(id)
        setActive('qr-detail')
        scrollTop()
      },
      openCase: (id: string) => {
        setCaseDetailId(id)
        setActive('case-detail')
        scrollTop()
      },
      createQr: () => {
        setQrDetailId(null)
        setQrsAction('create')
        setActive('qrs')
        scrollTop()
      },
      addItem: () => {
        setItemsAction('add')
        setActive('items')
        scrollTop()
      },
      addFamilyMember: () => {
        setFamilyAction('add')
        setActive('family')
        scrollTop()
      },
      createEmergencyProfile: () => {
        setEmergencyAction('create')
        setActive('emergency')
        scrollTop()
      },
    }),
    [go, scrollTop],
  )

  const view = (() => {
    switch (active) {
      case 'dashboard':
        return <OverviewView nav={nav} />
      case 'qrs':
        return <QrsView nav={nav} initialQuery={qrsQuery} initialAction={qrsAction} />
      case 'qr-detail':
        return qrDetailId ? (
          <QrDetailView qrId={qrDetailId} nav={nav} />
        ) : (
          <QrsView nav={nav} initialQuery="" />
        )
      case 'items':
        return <ItemsView nav={nav} initialAction={itemsAction} />
      case 'collections':
        return <CollectionsView nav={nav} />
      case 'family':
        return <FamilyView nav={nav} initialAction={familyAction} />
      case 'emergency':
        return <EmergencyView nav={nav} initialAction={emergencyAction} />
      case 'scans':
        return <ScansView nav={nav} />
      case 'lost-found':
        return <LostFoundView nav={nav} />
      case 'case-detail':
        return caseDetailId ? <CaseDetailView caseId={caseDetailId} nav={nav} /> : <LostFoundView nav={nav} />
      case 'recovery':
        return <RecoveryView nav={nav} />
      case 'messages':
        return <MessagesView nav={nav} />
      case 'notifications':
        return <NotificationsView nav={nav} />
      case 'privacy':
        return <PrivacyView />
      case 'security':
        return <SecurityView />
      case 'settings':
        return <SettingsView />
      case 'orders':
        return <OrdersView />
      case 'support':
        return <SupportView />
      case 'insights':
        return <InsightsView />
      default:
        return <OverviewView nav={nav} />
    }
  })()

  return (
    <DashboardShell active={active} onNavigate={go} onSearch={(q) => { setQrsQuery(q); go('qrs') }}>
      <motion.div
        key={`${active}-${qrDetailId ?? ''}-${caseDetailId ?? ''}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        {view}
      </motion.div>
    </DashboardShell>
  )
}
