'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiDelete, apiPatch, apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Chip, ErrorPanel, Field, ListSkeleton, PageHeader, safeJsonParse, showErr } from '../ui'
import { Reveal, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import { Float3D } from '@/components/shared/scroll-3d'
import type { DashboardNav } from '../types'
import { Accessibility, BadgeCheck, CircleAlert, Pencil, Trash2, UserRoundPlus, UsersRound } from 'lucide-react'

interface FamilyMember {
  id: string
  name: string
  relation: string
  ageGroup: 'ADULT' | 'CHILD' | 'ELDER'
  age: number | null
  phone: string | null
  contactVerified: boolean
  availability: string
  permissions: string | null
}

const PERMISSION_FIELDS = [
  { key: 'receiveNotifications', label: 'Receives notifications' },
  { key: 'manageIdentities', label: 'Can manage identities' },
  { key: 'emergencyContact', label: 'Emergency contact' },
]

const AGE_GROUP_TONE: Record<string, string> = {
  CHILD: 'bg-accent text-accent-foreground border-teal-200',
  ELDER: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  ADULT: 'bg-secondary text-ink border-line',
}

export default function FamilyView({ initialAction }: { nav?: DashboardNav; initialAction?: 'add' }) {
  const { data, error, loading, refresh } = useApi<{ members: FamilyMember[] }>('/api/family')
  const [addOpen, setAddOpen] = useState(initialAction === 'add')
  const [editTarget, setEditTarget] = useState<FamilyMember | null>(null)
  const [removeTarget, setRemoveTarget] = useState<FamilyMember | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const members = data?.members ?? []

  const markVerified = async (m: FamilyMember) => {
    setBusyId(m.id)
    try {
      await apiPatch('/api/family', { id: m.id, contactVerified: true })
      toast.success(`${m.name}'s contact marked verified`)
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <PageHeader title="Family" description="The people tied to your identities - kids, elders and co-managers.">
        <Float3D y={6} className="hidden sm:block">
          <span
            aria-hidden
            className="glass-chip neon-teal flex h-11 w-11 items-center justify-center rounded-xl text-brand"
          >
            <UsersRound className="size-5" aria-hidden />
          </span>
        </Float3D>
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setAddOpen(true)}>
          <UserRoundPlus className="size-4" aria-hidden /> Add member
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <Reveal y={14}>
          <ListSkeleton rows={3} />
        </Reveal>
      ) : members.length === 0 ? (
        <Reveal y={14}>
          <EmptyState
            icon={<UsersRound className="size-5" aria-hidden />}
            title="No family members yet"
            description="Add the people who matter. Child profiles get guardian consent and elder profiles get a large-text emergency page."
            action={
              <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setAddOpen(true)}>
                <UserRoundPlus className="size-4" aria-hidden /> Add your first member
              </Button>
            }
          />
        </Reveal>
      ) : (
        <Stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {members.map((m) => {
            const perms = safeJsonParse<Record<string, boolean>>(m.permissions, {})
            return (
              <StaggerItem key={m.id} className="h-full">
                <Tilt3D max={5} className="h-full rounded-xl">
                  <Card className="card-lift h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-base font-semibold text-white">
                        {m.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-ink">{m.name}</h3>
                          {m.ageGroup === 'ELDER' ? (
                            <Badge variant="outline" className="shrink-0 border-cyan-200 bg-cyan-50 text-[11px] text-cyan-700">
                              <Accessibility className="mr-1 size-3" aria-hidden /> Large-text emergency page
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {m.relation}
                          {m.age !== null ? ` · ${m.age} yrs` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${AGE_GROUP_TONE[m.ageGroup]}`}
                      >
                        {m.ageGroup}
                      </span>
                      {m.contactVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          <BadgeCheck className="size-3" aria-hidden /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">
                          <CircleAlert className="size-3" aria-hidden /> Pending verification
                        </span>
                      )}
                      {PERMISSION_FIELDS.filter((p) => perms[p.key]).map((p) => (
                        <Chip key={p.key} tone="neutral">
                          {p.label}
                        </Chip>
                      ))}
                    </div>

                    {m.phone ? <p className="mt-2 font-mono text-xs text-ink-soft">{m.phone}</p> : null}

                    <div className="mt-3 flex items-center justify-end gap-1 border-t border-line pt-2">
                      {!m.contactVerified ? (
                        <Button
                          variant="outline"
                          className="h-11 text-xs"
                          disabled={busyId === m.id}
                          onClick={() => markVerified(m)}
                        >
                          Confirm contact
                        </Button>
                      ) : null}
                      <Button variant="ghost" className="h-11 gap-2 text-sm" onClick={() => setEditTarget(m)}>
                        <Pencil className="size-4" aria-hidden /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 text-red-600"
                        aria-label={`Remove ${m.name}`}
                        onClick={() => setRemoveTarget(m)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                </Tilt3D>
              </StaggerItem>
            )
          })}
        </Stagger>
      )}

      <MemberFormDialog
        open={addOpen || !!editTarget}
        member={editTarget}
        onOpenChange={(v) => {
          if (!v) {
            setAddOpen(false)
            setEditTarget(null)
          }
        }}
        onSaved={refresh}
      />

      {/* Remove confirm */}
      <AlertDialog open={!!removeTarget} onOpenChange={(v) => !v && setRemoveTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removeTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access tied to your account immediately. Any emergency profiles for this person stay
              under your control and are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={async (e) => {
                e.preventDefault()
                if (!removeTarget) return
                try {
                  await apiDelete(`/api/family?id=${removeTarget.id}`)
                  toast.success(`${removeTarget.name} removed`)
                  setRemoveTarget(null)
                  refresh()
                } catch (err) {
                  showErr(err)
                }
              }}
            >
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function MemberFormDialog({
  open,
  member,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  member: FamilyMember | null
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const editing = !!member
  const [name, setName] = useState('')
  const [relation, setRelation] = useState('')
  const [ageGroup, setAgeGroup] = useState('ADULT')
  const [age, setAge] = useState('')
  const [phone, setPhone] = useState('')
  const [perms, setPerms] = useState<Record<string, boolean>>({
    receiveNotifications: true,
    manageIdentities: false,
    emergencyContact: false,
  })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(member?.name ?? '')
    setRelation(member?.relation ?? '')
    setAgeGroup(member?.ageGroup ?? 'ADULT')
    setAge(member?.age !== null && member?.age !== undefined ? String(member.age) : '')
    setPhone(member?.phone ?? '')
    const saved = safeJsonParse<Record<string, boolean>>(member?.permissions, {})
    setPerms({
      receiveNotifications: saved.receiveNotifications ?? member?.ageGroup !== 'CHILD',
      manageIdentities: saved.manageIdentities ?? false,
      emergencyContact: saved.emergencyContact ?? false,
    })
  }, [open, member])

  const submit = async () => {
    if (name.trim().length < 2) {
      toast.error('Name needs at least 2 characters')
      return
    }
    if (relation.trim().length < 2) {
      toast.error('Relation needs at least 2 characters (e.g. daughter)')
      return
    }
    setBusy(true)
    const payload = {
      name: name.trim(),
      relation: relation.trim(),
      ageGroup,
      age: age.trim() ? Number(age) : undefined,
      phone: phone.trim(),
      permissions: JSON.stringify(perms),
    }
    try {
      if (editing && member) {
        await apiPatch('/api/family', { id: member.id, ...payload })
        toast.success(`${payload.name} updated`)
      } else {
        const res = await apiPost<{ consentRecorded: boolean }>('/api/family', payload)
        toast.success(`${payload.name} added`)
        if (res.consentRecorded) toast.info('Guardian consent recorded for this child profile')
      }
      onOpenChange(false)
      onSaved()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-md thin-scroll">
        <DialogHeader>
          <DialogTitle className="font-display">{editing ? 'Edit member' : 'Add family member'}</DialogTitle>
          <DialogDescription>
            {ageGroup === 'CHILD'
              ? 'Child profiles get guardian consent recorded automatically and restricted defaults.'
              : 'Members help recover items and can receive emergency notifications.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={80} />
            </Field>
            <Field label="Relation" hint="e.g. daughter, father">
              <Input value={relation} onChange={(e) => setRelation(e.target.value)} className="h-11" maxLength={30} />
            </Field>
            <Field label="Age group">
              <Select value={ageGroup} onValueChange={setAgeGroup}>
                <SelectTrigger className="h-11 w-full" aria-label="Age group">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CHILD">Child</SelectItem>
                  <SelectItem value="ADULT">Adult</SelectItem>
                  <SelectItem value="ELDER">Elder</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Age" hint="Optional">
              <Input
                type="number"
                min={0}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="h-11"
                aria-label="Age"
              />
            </Field>
          </div>
          <Field label="Phone" hint="Used for emergency reach-outs.">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" maxLength={20} />
          </Field>
          <div className="rounded-xl border border-line p-3">
            <p className="mb-2 text-sm font-medium text-ink">Permissions</p>
            {PERMISSION_FIELDS.map((p) => (
              <div key={p.key} className="flex min-h-11 items-center justify-between gap-3 py-1">
                <span className="text-sm text-ink-soft">{p.label}</span>
                <Switch
                  checked={!!perms[p.key]}
                  onCheckedChange={(v) => setPerms((s) => ({ ...s, [p.key]: v }))}
                  aria-label={p.label}
                />
              </div>
            ))}
            {ageGroup === 'CHILD' ? (
              <p className="mt-2 text-xs text-ink-soft">
                Guardian consent will be recorded when you save this child profile.
              </p>
            ) : null}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="liquid-btn liquid-btn-primary h-11" onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : editing ? 'Save changes' : 'Add member'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
