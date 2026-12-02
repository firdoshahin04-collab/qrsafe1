'use client'

import { useState } from 'react'
import {
  ChevronDown,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  ShieldOff,
  ShieldPlus,
  UserCog,
  UserPen,
} from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/empty-state'
import { Reveal, Stagger, StaggerItem } from '@/components/shared/reveal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiPatch, apiPost, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, ConfirmDialog, fmtDate, LoadError, TableSkeleton } from '../kit'

interface StaffRow {
  id: string
  email: string
  name: string
  role: string
  roleLabel: string
  status: string
  mfaEnabled: boolean
  createdAt: string
  activeSessions: number
}

interface StaffData {
  staff: StaffRow[]
  availableRoles: string[]
  rolePermissions: Record<string, string[]>
}

const ROLE_LABEL_FALLBACK: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORDER_MANAGER: 'Order Manager',
  CUSTOMER_SUPPORT: 'Customer Support',
  PRODUCT_MANAGER: 'Product Manager',
  FINANCE_MANAGER: 'Finance Manager',
  OPERATIONS_MANAGER: 'Operations Manager',
  SECURITY_REVIEWER: 'Security Reviewer',
}

export default function StaffView() {
  const { admin } = useAdminSession()
  const isSuperAdmin = admin.role === 'SUPER_ADMIN'
  const { data, error, loading, refresh } = useApi<StaffData>('/api/admin/staff')

  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ email: '', name: '', role: 'CUSTOMER_SUPPORT', password: '' })
  const [addBusy, setAddBusy] = useState(false)

  const [resetTarget, setResetTarget] = useState<StaffRow | null>(null)
  const [resetPassword, setResetPassword] = useState('')
  const [emailTarget, setEmailTarget] = useState<StaffRow | null>(null)
  const [newEmail, setNewEmail] = useState('')
  const [suspendTarget, setSuspendTarget] = useState<StaffRow | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<StaffRow | null>(null)
  const [matrixOpen, setMatrixOpen] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  async function addStaff() {
    if (!addForm.email.trim() || !addForm.name.trim()) {
      toast.error('Email and name are required')
      return
    }
    if (addForm.password.length < 12) {
      toast.error('Staff passwords need at least 12 characters')
      return
    }
    setAddBusy(true)
    try {
      await apiPost('/api/admin/staff', {
        email: addForm.email.trim(),
        name: addForm.name.trim(),
        role: addForm.role,
        password: addForm.password,
      })
      toast.success(`${addForm.email} provisioned. They must change the password at first sign in.`)
      setAddOpen(false)
      setAddForm({ email: '', name: '', role: 'CUSTOMER_SUPPORT', password: '' })
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create staff account')
    } finally {
      setAddBusy(false)
    }
  }

  async function patchStaff(id: string, payload: Record<string, unknown>, successMessage: string) {
    setBusyId(id)
    try {
      await apiPatch('/api/admin/staff', { id, ...payload })
      toast.success(successMessage)
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusyId(null)
    }
  }

  async function resetPasswordSubmit() {
    if (!resetTarget) return
    if (resetPassword.length < 12) {
      toast.error('New password needs at least 12 characters')
      return
    }
    await patchStaff(resetTarget.id, { action: 'reset_password', password: resetPassword }, `${resetTarget.email}'s password was reset`)
    setResetTarget(null)
    setResetPassword('')
  }

  async function changeEmailSubmit() {
    if (!emailTarget) return
    const email = newEmail.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Enter a valid email address')
      return
    }
    if (email === emailTarget.email) {
      toast.error('Choose a different email than the current one')
      return
    }
    await patchStaff(emailTarget.id, { action: 'set_email', email }, `Login email changed to ${email}`)
    setEmailTarget(null)
    setNewEmail('')
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Staff"
        description="Administrator accounts, roles and live sessions."
        actions={
          isSuperAdmin ? (
            <Button className="liquid-btn liquid-btn-primary h-9" onClick={() => setAddOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> Add staff
            </Button>
          ) : null
        }
      />

      {!isSuperAdmin ? (
        <div className="rounded-xl border border-line bg-mint/50 px-4 py-3 text-[13px] text-ink">
          Viewing staff is allowed for your role. Provisioning, role changes and password resets are Super Admin functions.
        </div>
      ) : null}

      {loading && !data ? (
        <TableSkeleton rows={4} cols={6} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : !data || data.staff.length === 0 ? (
        <EmptyState title="No staff accounts" description="Administrator accounts will appear here." />
      ) : (
        <Reveal delay={0.1} y={18}>
        <div className="liquid-glass overflow-hidden rounded-xl">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">Administrator</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>MFA</TableHead>
                <TableHead>Sessions</TableHead>
                <TableHead>Since</TableHead>
                {isSuperAdmin ? <TableHead className="pr-4 text-right">Manage</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.staff.map((s) => (
                <TableRow key={s.id} className="h-11">
                  <TableCell className="pl-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-night text-[10px] font-semibold text-white">
                        {s.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-[13px] font-medium text-ink">{s.name}</p>
                        <p className="truncate text-xs text-ink-soft">{s.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {isSuperAdmin ? (
                      <Select
                        value={s.role}
                        disabled={s.id === admin.id}
                        onValueChange={(role) =>
                          patchStaff(s.id, { action: 'set_role', role }, `${s.email} is now ${ROLE_LABEL_FALLBACK[role] ?? role}`)
                        }
                      >
                        <SelectTrigger
                          className="h-8 w-44 text-xs"
                          aria-label={`Role for ${s.email}`}
                          title={s.id === admin.id ? 'You cannot change your own role' : undefined}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {data.availableRoles.map((r) => (
                            <SelectItem key={r} value={r} disabled={s.id === admin.id}>
                              {ROLE_LABEL_FALLBACK[r] ?? r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="outline" className="bg-secondary text-[11px] text-ink-soft">
                        {s.roleLabel}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', s.status === 'ACTIVE' ? 'text-emerald-700' : 'text-red-600')}>
                      <span className={cn('h-1.5 w-1.5 rounded-full', s.status === 'ACTIVE' ? 'bg-good' : 'bg-danger-soft')} aria-hidden />
                      {s.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                    </span>
                  </TableCell>
                  <TableCell>
                    {s.mfaEnabled ? (
                      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">On</Badge>
                    ) : (
                      <Badge variant="outline" className="border-line bg-secondary text-[10px] text-ink-soft">Off</Badge>
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums text-ink-soft">{s.activeSessions}</TableCell>
                  <TableCell className="text-xs text-ink-soft">{fmtDate(s.createdAt)}</TableCell>
                  {isSuperAdmin ? (
                    <TableCell className="pr-4 text-right">
                      <span className="inline-flex items-center gap-0.5">
                        {busyId === s.id ? (
                          <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin text-ink-soft" aria-hidden />
                        ) : null}
                        {s.status === 'ACTIVE' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-red-600 hover:bg-red-50"
                            disabled={busyId === s.id || s.id === admin.id}
                            onClick={() => setSuspendTarget(s)}
                            title={s.id === admin.id ? 'You cannot suspend your own account' : 'Suspend'}
                          >
                            <ShieldOff className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-emerald-700 hover:bg-emerald-50"
                            disabled={busyId === s.id}
                            onClick={() => patchStaff(s.id, { action: 'unsuspend' }, `${s.email} reactivated`)}
                          >
                            <ShieldPlus className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-ink-soft hover:text-ink"
                          disabled={busyId === s.id}
                          title="Revoke all sessions"
                          onClick={() => setRevokeTarget(s)}
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-ink-soft hover:text-ink"
                          disabled={busyId === s.id}
                          title="Change login email"
                          onClick={() => {
                            setEmailTarget(s)
                            setNewEmail('')
                          }}
                        >
                          <UserPen className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-ink-soft hover:text-ink"
                          disabled={busyId === s.id}
                          title="Reset password"
                          onClick={() => {
                            setResetTarget(s)
                            setResetPassword('')
                          }}
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </span>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        </Reveal>
      )}

      {/* Permission matrix */}
      {data && data.rolePermissions ? (
        <Reveal delay={0.18} y={18}>
        <Collapsible open={matrixOpen} onOpenChange={setMatrixOpen}>
          <div className="rounded-xl border border-line bg-card">
            <CollapsibleTrigger className="flex w-full items-center justify-between px-4 py-3.5">
              <span className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
                <UserCog className="h-4 w-4 text-brand" aria-hidden /> Role permission matrix
              </span>
              <ChevronDown className={cn('h-4 w-4 text-ink-soft transition-transform', matrixOpen && 'rotate-180')} aria-hidden />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Stagger className="grid gap-3 border-t border-line px-4 py-4 md:grid-cols-2" step={0.05}>
                {Object.entries(data.rolePermissions).map(([role, perms]) => (
                  <StaggerItem key={role}>
                    <div className="h-full rounded-lg border border-line/70 bg-muted/30 p-3.5">
                      <p className="text-[13px] font-semibold text-ink">{ROLE_LABEL_FALLBACK[role] ?? role}</p>
                      <p className="mt-0.5 text-[11px] text-ink-soft">
                        {perms.length} permission{perms.length === 1 ? '' : 's'} - enforced on every API call
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {perms.map((p) => (
                          <li key={p} className="rounded border border-line bg-card px-1.5 py-0.5 font-mono text-[10px] text-ink-soft">
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            </CollapsibleContent>
          </div>
        </Collapsible>
        </Reveal>
      ) : null}

      {/* Add staff dialog */}
      <Dialog open={addOpen} onOpenChange={(open) => { if (!addBusy) setAddOpen(open) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Provision staff account</DialogTitle>
            <DialogDescription>
              The new administrator signs in with this password and is prompted to change it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="staff-email">Email</Label>
              <Input
                id="staff-email"
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="name@qrsafe.in"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-name">Name</Label>
              <Input
                id="staff-name"
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={addForm.role} onValueChange={(role) => setAddForm((f) => ({ ...f, role }))}>
                <SelectTrigger aria-label="Staff role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {data?.availableRoles.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABEL_FALLBACK[r] ?? r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-password">Temporary password (12+ characters)</Label>
              <Input
                id="staff-password"
                type="password"
                value={addForm.password}
                onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Use a strong generated password"
              />
              <p className={cn('text-xs', addForm.password.length >= 12 ? 'text-good' : 'text-ink-soft')}>
                {addForm.password.length}/12 characters minimum
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={addBusy} className="liquid-btn liquid-btn-ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary" onClick={addStaff} disabled={addBusy}>
              {addBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null} Create account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change email dialog */}
      <Dialog open={!!emailTarget} onOpenChange={(open) => { if (!open) setEmailTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Change login email for {emailTarget?.email}</DialogTitle>
            <DialogDescription>
              They will use the new email at sign in. All their sessions are revoked immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="new-staff-email">New login email</Label>
            <Input
              id="new-staff-email"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="name@qrsafe.in"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost" onClick={() => setEmailTarget(null)}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary" onClick={changeEmailSubmit} disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())}>
              Change email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password dialog */}
      <Dialog open={!!resetTarget} onOpenChange={(open) => { if (!open) setResetTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset password for {resetTarget?.email}</DialogTitle>
            <DialogDescription>
              All of their sessions are revoked immediately and they must set a new password at next sign in.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="new-staff-password">New password (12+ characters)</Label>
            <Input
              id="new-staff-password"
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="liquid-btn liquid-btn-ghost" onClick={() => setResetTarget(null)}>
              Cancel
            </Button>
            <Button className="liquid-btn liquid-btn-primary" onClick={resetPasswordSubmit} disabled={resetPassword.length < 12}>
              Reset password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!suspendTarget}
        onOpenChange={(open) => {
          if (!open) setSuspendTarget(null)
        }}
        title={`Suspend ${suspendTarget?.email ?? ''}?`}
        description="The administrator loses access immediately and all their sessions are revoked. Reactivate at any time."
        confirmLabel="Suspend administrator"
        destructive
        onConfirm={() => {
          if (suspendTarget) patchStaff(suspendTarget.id, { action: 'suspend' }, `${suspendTarget.email} suspended`)
        }}
      />

      <ConfirmDialog
        open={!!revokeTarget}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null)
        }}
        title={`Revoke sessions for ${revokeTarget?.email ?? ''}?`}
        description="They will be signed out everywhere and need to sign in again."
        confirmLabel="Revoke sessions"
        onConfirm={() => {
          if (revokeTarget) patchStaff(revokeTarget.id, { action: 'revoke_sessions' }, `Sessions revoked for ${revokeTarget.email}`)
        }}
      />
    </div>
  )
}
