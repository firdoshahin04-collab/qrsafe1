'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useAppStore } from '@/store/app-store'
import { useApi } from '@/lib/use-api'
import { Reveal, RevealSide, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import { MetricCard } from '@/components/shared/metric-card'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { EASE_OUT } from '@/components/shared/reveal'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Chip, ErrorPanel, ListSkeleton, PURPOSE_META, SectionTitle, CASE_STATUS_TONE, CASE_STATUS_LABEL, timeAgo, greeting } from '../ui'
import type { DashboardNav } from '../types'
import {
  ArrowUpRight,
  Bell,
  PackagePlus,
  PackageSearch,
  QrCode,
  ScanLine,
  Siren,
  UsersRound,
} from 'lucide-react'

interface OverviewPayload {
  stats: {
    totalQrs: number
    activeQrs: number
    pausedQrs: number
    revokedQrs: number
    items: number
    lostItems: number
    foundReports: number
    recovered: number
    emergencyProfiles: number
    familyMembers: number
    unreadNotifications: number
  }
  recentScans: Array<{
    id: string
    result: string
    createdAt: string
    qr: { name: string; ref: string; purpose: string }
  }>
  recentNotifications: Array<{ id: string; title: string; body: string; read: boolean; createdAt: string }>
  recentCases: Array<{ id: string; ref: string; status: string; qr: { name: string; ref: string }; updatedAt: string }>
}

const QUICK_ACTIONS = [
  { key: 'create-qr', label: 'Create QR identity', hint: 'New scannable identity', Icon: QrCode, action: 'createQr' },
  { key: 'register-item', label: 'Register an item', hint: 'Attach a QR to what you own', Icon: PackagePlus, action: 'addItem' },
  { key: 'add-family', label: 'Add family member', hint: 'Share recovery superpowers', Icon: UsersRound, action: 'addFamilyMember' },
  { key: 'add-emergency', label: 'Emergency profile', hint: 'For kids, elders, medical needs', Icon: Siren, action: 'createEmergencyProfile' },
] as const

export default function OverviewView({ nav }: { nav: DashboardNav }) {
  const user = useAppStore((s) => s.user)
  const reduce = useReducedMotion()
  const { data, error, loading, refresh } = useApi<OverviewPayload>('/api/dashboard/overview')

  const stats = data?.stats
  const actions = {
    createQr: nav.createQr,
    addItem: nav.addItem,
    addFamilyMember: nav.addFamilyMember,
    createEmergencyProfile: nav.createEmergencyProfile,
  }
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U'

  return (
    <div className="space-y-8">
      {/* Cinematic 3D welcome banner */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 22, rotateX: 10, filter: 'blur(5px)' }}
        animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.65, ease: EASE_OUT }}
        style={{ transformPerspective: 1100 }}
        className="fx-aurora relative overflow-hidden rounded-3xl border border-line bg-card p-6 sm:p-8"
      >
        <FloatingOrbs count={6} className="opacity-60" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full bg-violet/12 blur-3xl"
        />
        <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
          <motion.span
            animate={reduce ? undefined : { rotateY: [0, 14, 0, -14, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformPerspective: 600 }}
            className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-cyan font-display text-2xl font-bold text-white neon-teal"
            aria-hidden="true"
          >
            {initial}
          </motion.span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {greeting()}, {user?.name?.split(' ')[0] ?? 'there'}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              Here&apos;s what&apos;s happening with your identities - everything one tap away below.
            </p>
          </div>
          <Button
            className="h-11 w-full gap-2 bg-gradient-to-r from-brand to-cyan text-[#04121a] shadow-[0_10px_26px_-10px_rgba(20,217,194,0.7)] transition-transform hover:-translate-y-0.5 sm:w-auto"
            onClick={nav.createQr}
          >
            <QrCode className="size-4" aria-hidden />
            New QR identity
          </Button>
        </div>
      </motion.div>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCard
            label="Total QRs"
            value={stats?.totalQrs ?? 0}
            loading={loading}
            icon={<QrCode className="size-4" aria-hidden />}
            tone="brand"
            hint={`${stats?.pausedQrs ?? 0} paused, ${stats?.revokedQrs ?? 0} revoked`}
            onClick={() => nav.go('qrs')}
          />
          <MetricCard
            label="Active"
            value={stats?.activeQrs ?? 0}
            loading={loading}
            icon={<ScanLine className="size-4" aria-hidden />}
            tone="good"
            hint="Ready to be scanned"
            onClick={() => nav.go('qrs')}
          />
          <MetricCard
            label="Lost items"
            value={stats?.lostItems ?? 0}
            loading={loading}
            icon={<PackageSearch className="size-4" aria-hidden />}
            tone={stats && stats.lostItems > 0 ? 'warn' : 'default'}
            hint={`${stats?.items ?? 0} items registered`}
            onClick={() => nav.go('lost-found')}
          />
          <MetricCard
            label="Found reports"
            value={stats?.foundReports ?? 0}
            loading={loading}
            icon={<Bell className="size-4" aria-hidden />}
            tone={stats && stats.foundReports > 0 ? 'brand' : 'default'}
            hint={`${stats?.recovered ?? 0} recovered all-time`}
            onClick={() => nav.go('lost-found')}
          />
        </div>
      )}

      {/* Quick actions — 3D glass launchpad tiles */}
      <section aria-labelledby="quick-actions">
        <SectionTitle>Quick actions</SectionTitle>
        <Stagger>
          <div id="quick-actions" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {QUICK_ACTIONS.map(({ key, label, hint, Icon, action }) => (
              <StaggerItem key={key} className="h-full">
                <Tilt3D max={7} className="h-full">
                  <button
                    type="button"
                    onClick={() => actions[action]()}
                    className="fx-tile card-lift group flex h-full min-h-20 w-full items-center gap-3 rounded-xl border border-line bg-card p-4 text-left"
                  >
                    <span className="fx-tile-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{label}</span>
                      <span className="block truncate text-xs text-ink-soft">{hint}</span>
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="fx-tile-arrow size-4 shrink-0 text-brand"
                    />
                  </button>
                </Tilt3D>
              </StaggerItem>
            ))}
          </div>
        </Stagger>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent scans */}
        <RevealSide direction="left">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">Recent scans</CardTitle>
              <Button variant="ghost" size="sm" className="h-11 text-brand" onClick={() => nav.go('scans')}>
                View all
              </Button>
            </CardHeader>
          <CardContent>
            {loading ? (
              <ListSkeleton rows={3} />
            ) : (data?.recentScans?.length ?? 0) === 0 ? (
              <EmptyState
                icon={<ScanLine className="size-5" aria-hidden />}
                title="No scans yet"
                description="When someone scans one of your QR codes, it shows up here instantly."
              />
            ) : (
                <ol className="relative space-y-4 border-l border-line pl-4">
                  {data?.recentScans.map((scan) => {
                    const meta = PURPOSE_META[scan.qr.purpose]
                    return (
                      <li key={scan.id} className="relative">
                        <span
                          aria-hidden
                          className="absolute -left-[21px] top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full border-2 border-brand bg-background"
                        />
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-medium text-ink">{scan.qr.name}</span>
                          <Chip tone={scan.result === 'APPROVED' ? 'good' : scan.result === 'REVOKED' ? 'danger' : 'warn'}>
                            {scan.result}
                          </Chip>
                          {meta ? <Chip tone="brand">{meta.label}</Chip> : null}
                          <span className="ml-auto text-xs text-ink-soft">{timeAgo(scan.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-ink-soft">{scan.qr.ref}</p>
                      </li>
                    )
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </RevealSide>

        {/* Notifications + cases */}
        <RevealSide direction="right" delay={0.08}>
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-base">Notifications</CardTitle>
                <Button variant="ghost" size="sm" className="h-11 text-brand" onClick={() => nav.go('notifications')}>
                  View all
                </Button>
              </CardHeader>
            <CardContent className="space-y-2.5">
              {loading ? (
                <ListSkeleton rows={2} />
              ) : (data?.recentNotifications?.length ?? 0) === 0 ? (
                <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-ink-soft">
                  You are all caught up.
                </p>
              ) : (
                data?.recentNotifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="flex items-start gap-2.5 rounded-lg border border-line px-3 py-2.5">
                    <span
                      aria-hidden
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-brand'}`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{n.title}</p>
                      <p className="line-clamp-1 text-xs text-ink-soft">{n.body}</p>
                    </div>
                    <span className="ml-auto shrink-0 text-[11px] text-ink-soft">{timeAgo(n.createdAt)}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Active recovery cases</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {loading ? (
                  <ListSkeleton rows={2} />
                ) : (data?.recentCases?.length ?? 0) === 0 ? (
                  <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-ink-soft">
                    No open cases. Long may it last.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {data?.recentCases.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => nav.openCase(c.id)}
                        className="card-lift flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-3.5 py-2 text-left"
                      >
                        <Chip tone={CASE_STATUS_TONE[c.status] ?? 'neutral'}>{CASE_STATUS_LABEL[c.status] ?? c.status}</Chip>
                        <span className="max-w-[180px] truncate text-sm font-medium text-ink">{c.qr.name}</span>
                        <span className="font-mono text-[11px] text-ink-soft">{c.ref}</span>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </RevealSide>
      </div>

      {/* Status breakdown */}
      {!loading && !error && stats ? (
        <Reveal delay={0.1}>
          <section aria-labelledby="status-breakdown">
            <SectionTitle>Status breakdown</SectionTitle>
            <div id="status-breakdown" className="flex flex-wrap items-center gap-3">
              <StatusBadge status="ACTIVE" />
              <span className="text-sm text-ink-soft">{stats.activeQrs}</span>
              <StatusBadge status="PAUSED" />
              <span className="text-sm text-ink-soft">{stats.pausedQrs}</span>
              <StatusBadge status="REVOKED" />
              <span className="text-sm text-ink-soft">{stats.revokedQrs}</span>
              <span className="ml-auto text-xs text-ink-soft">
                {stats.emergencyProfiles} emergency profiles · {stats.familyMembers} family members
              </span>
            </div>
          </section>
        </Reveal>
      ) : null}
    </div>
  )
}
