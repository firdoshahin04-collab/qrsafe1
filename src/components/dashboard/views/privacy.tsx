'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { apiPost, useApi } from '@/lib/use-api'
import { useAppStore } from '@/store/app-store'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Chip, VIS_FIELD_LABEL, ErrorPanel, ListSkeleton, PageHeader, fmtDateTime } from '../ui'
import { Reveal3D, RevealSide } from '@/components/shared/reveal'
import { Database, EyeOff, FileDown, ShieldCheck, Trash2 } from 'lucide-react'

interface PrivacyPayload {
  consents: Array<{ id: string; scope: string; target: string | null; granted: boolean; detail: string | null; createdAt: string }>
  exposure: Array<{ ref: string; name: string; status: string; publicFields: string[]; medicalPublic: boolean }>
  activeQrs: number
  totalQrs: number
}

const RETENTION_RULES = [
  { title: 'Profile data', rule: 'Kept while your account exists. Deleted immediately and irreversibly when you delete the account.' },
  { title: 'Case messages', rule: 'Kept for 24 months so disputes can be resolved, then automatically erased.' },
  { title: 'Scan events', rule: 'Aggregated for analytics after 12 months; raw scan rows are removed.' },
  { title: 'Orders', rule: 'Financial records are retained for 7 years as required by tax law - nothing else.' },
  { title: 'Uploaded files', rule: 'Photos on found reports are removed 6 months after their case closes.' },
]

export default function PrivacyView() {
  const { data, error, loading, refresh } = useApi<PrivacyPayload>('/api/privacy/consents')
  const setUser = useAppStore((s) => s.setUser)
  const navigate = useAppStore((s) => s.navigate)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const deleteAccount = async () => {
    setBusy(true)
    try {
      await apiPost('/api/account', { password })
      toast.success('Account deleted. Goodbye - and thank you for trusting QRSafe.')
      setUser(null)
      navigate('home')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Account was not deleted')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Privacy"
        description="Your data, your rules. See exactly what is public, what we keep, and how to leave."
      >
        <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11 gap-2" onClick={() => (window.location.href = '/api/account')}>
          <FileDown className="size-4" aria-hidden /> Export my data (JSON)
        </Button>
        <Button variant="destructive" className="h-11 gap-2" onClick={() => setDeleteOpen(true)}>
          <Trash2 className="size-4" aria-hidden /> Delete account
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <>
          {/* Public exposure per QR */}
          <section aria-labelledby="exposure">
            <Reveal3D>
              <Card>
                <CardHeader>
                  <CardTitle id="exposure" className="flex items-center gap-2 text-base">
                    <EyeOff className="size-4" aria-hidden /> What is public, per identity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(data?.exposure?.length ?? 0) === 0 ? (
                    <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-ink-soft">
                      No QR identities yet - nothing is public.
                    </p>
                  ) : (
                    data?.exposure.map((e) => (
                      <div key={e.ref} className="rounded-xl border border-line p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-ink">{e.name}</span>
                          <span className="font-mono text-[11px] text-ink-soft">{e.ref}</span>
                          <StatusBadge status={e.status} className="ml-auto scale-90" />
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {e.publicFields.length === 0 ? (
                            <Chip tone="good">Nothing public</Chip>
                          ) : (
                            e.publicFields.map((f) => (
                              <Chip key={f} tone="brand">
                                {VIS_FIELD_LABEL[f] ?? f}
                              </Chip>
                            ))
                          )}
                          {e.medicalPublic ? <Chip tone="danger">Medical alert public</Chip> : null}
                        </div>
                      </div>
                    ))
                  )}
                  <p className="text-xs text-ink-soft">
                    {data?.activeQrs ?? 0} active identities with public fields out of {data?.totalQrs ?? 0} total.
                  </p>
                </CardContent>
              </Card>
            </Reveal3D>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Consent history */}
            <section aria-labelledby="consent-history">
              <RevealSide direction="left">
                <Card>
                  <CardHeader>
                    <CardTitle id="consent-history" className="flex items-center gap-2 text-base">
                      <ShieldCheck className="size-4" aria-hidden /> Consent history
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(data?.consents?.length ?? 0) === 0 ? (
                      <p className="text-sm text-ink-soft">No consent events recorded yet.</p>
                    ) : (
                      <ol className="space-y-3 border-l border-line pl-4">
                        {data?.consents.map((c) => (
                          <li key={c.id} className="relative text-sm">
                            <span
                              aria-hidden
                              className={`absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 ${c.granted ? 'border-brand' : 'border-red-400'} bg-background`}
                            />
                            <p className="font-medium text-ink">
                              {c.scope.replaceAll('_', ' ')} {c.granted ? 'granted' : 'revoked'}
                              {c.target ? ` - ${c.target}` : ''}
                            </p>
                            {c.detail ? <p className="text-xs text-ink-soft">{c.detail}</p> : null}
                            <p className="text-xs text-ink-soft">{fmtDateTime(c.createdAt)}</p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </CardContent>
                </Card>
              </RevealSide>
            </section>

            {/* Retention explainer */}
            <section aria-labelledby="retention">
              <RevealSide direction="right" delay={0.08}>
                <Card>
                  <CardHeader>
                    <CardTitle id="retention" className="flex items-center gap-2 text-base">
                      <Database className="size-4" aria-hidden /> How long we keep things
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {RETENTION_RULES.map((r) => (
                      <div key={r.title} className="rounded-lg border border-line p-3">
                        <p className="text-sm font-semibold text-ink">{r.title}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">{r.rule}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </RevealSide>
            </section>
          </div>
        </>
      )}

      {/* Delete account */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Delete your account</DialogTitle>
            <DialogDescription>
              This removes every identity, item, case, message and order permanently. Physical QR codes will
              stop working forever. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-ink">
              Type <span className="font-mono font-bold">DELETE</span> to confirm.
            </p>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              aria-label="Type DELETE to confirm"
              className="h-11 font-mono"
            />
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              aria-label="Password confirmation"
              className="h-11"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setDeleteOpen(false)} disabled={busy}>
              Keep my account
            </Button>
            <Button
              variant="destructive"
              className="h-11"
              disabled={busy || confirmText !== 'DELETE' || !password}
              onClick={deleteAccount}
            >
              {busy ? 'Deleting...' : 'Permanently delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
