'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiDelete, apiPatch, apiPost, useApi } from '@/lib/use-api'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Chip, ErrorPanel, Field, ListSkeleton, PageHeader, showErr } from '../ui'
import { QrPreviewDialog } from './preview-dialog'
import { Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'
import type { DashboardNav } from '../types'
import {
  Accessibility,
  Baby,
  HeartPulse,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react'

interface EmergencyProfile {
  id: string
  personName: string
  relation: 'SELF' | 'CHILD' | 'ELDER' | 'ADULT'
  preferredName: string | null
  language: string
  instructions: string | null
  medicalAlert: string | null
  medicalAlertOn: boolean
  contacts: string | null
  guardianApproved: boolean
  qr: { id: string; ref: string; name: string; status: string } | null
}

interface QrsPayload {
  qrs: Array<{ id: string; name: string; ref: string; purpose: string; status: string }>
}

const RELATION_META: Record<string, { label: string; Icon: typeof UserRound }> = {
  SELF: { label: 'Myself', Icon: UserRound },
  CHILD: { label: 'Child', Icon: Baby },
  ELDER: { label: 'Elder', Icon: Accessibility },
  ADULT: { label: 'Adult', Icon: UsersRound },
}

interface ContactRow {
  name: string
  phone: string
  relation: string
}

export default function EmergencyView({ initialAction }: { nav?: DashboardNav; initialAction?: 'create' }) {
  const { data, error, loading, refresh } = useApi<{ profiles: EmergencyProfile[] }>('/api/emergency')
  const qrs = useApi<QrsPayload>('/api/qrs?purpose=EMERGENCY&sort=name')
  const [formOpen, setFormOpen] = useState(initialAction === 'create')
  const [editTarget, setEditTarget] = useState<EmergencyProfile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EmergencyProfile | null>(null)
  const [previewTarget, setPreviewTarget] = useState<EmergencyProfile | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const profiles = data?.profiles ?? []

  const openPreview = (p: EmergencyProfile) => {
    setPreviewTarget(p)
    setPreviewOpen(true)
  }

  return (
    <div>
      <PageHeader title="Emergency profiles" description="Critical cards for kids, elders and yourself - shown only during emergency scans.">
        <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setFormOpen(true)}>
          <Plus className="size-4" aria-hidden /> Create profile
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={3} />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon={<HeartPulse className="size-5" aria-hidden />}
          title="No emergency profiles"
          description="Create one for a child's school bag or an elder's jacket. Finders see exactly the approved fields and nothing else."
          action={
            <Button className="liquid-btn liquid-btn-primary h-11" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" aria-hidden /> Create the first profile
            </Button>
          }
        />
      ) : (
        <Stagger className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => {
            const meta = RELATION_META[p.relation] ?? RELATION_META.ADULT
            const contacts = (() => {
              try {
                return JSON.parse(p.contacts || '[]') as ContactRow[]
              } catch {
                return []
              }
            })()
            return (
              <StaggerItem key={p.id} className="h-full">
                <Tilt3D max={5} className="h-full">
                  <Card className="card-lift">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                          <meta.Icon className="size-5" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-ink">
                            {p.preferredName || p.personName}
                          </h3>
                          <p className="mt-0.5 text-xs text-ink-soft">{meta.label}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {p.relation === 'CHILD' ? (
                              <Chip tone={p.guardianApproved ? 'good' : 'warn'}>
                                <ShieldCheck className="size-3" aria-hidden />
                                {p.guardianApproved ? 'Guardian approved' : 'Guardian approval missing'}
                              </Chip>
                            ) : null}
                            {p.medicalAlertOn ? <Chip tone="danger">Medical alert public</Chip> : null}
                            <Chip tone="neutral">
                              <Phone className="size-3" aria-hidden /> {contacts.length} contact{contacts.length === 1 ? '' : 's'}
                            </Chip>
                            <Chip tone="brand">{p.language === 'hi' ? 'Hindi page' : 'English page'}</Chip>
                          </div>
                        </div>
                      </div>

                      {p.instructions ? (
                        <p className="mt-3 line-clamp-2 rounded-lg bg-muted px-3 py-2 text-xs text-ink-soft">{p.instructions}</p>
                      ) : null}

                      {p.qr ? (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-line px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-ink">QR: {p.qr.name}</p>
                            <p className="font-mono text-[11px] text-ink-soft">{p.qr.ref}</p>
                          </div>
                          <StatusBadge status={p.qr.status} className="ml-auto scale-90" />
                        </div>
                      ) : (
                        <p className="mt-3 rounded-lg border border-dashed border-line px-3 py-2 text-xs text-ink-soft">
                          Not linked to a QR yet - link one to make this card scannable.
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap justify-end gap-1 border-t border-line pt-2">
                        <Button variant="outline" className="h-11 text-xs" onClick={() => openPreview(p)}>
                          Preview scan page
                        </Button>
                        <Button variant="ghost" className="h-11 gap-2 text-sm" onClick={() => setEditTarget(p)}>
                          <Pencil className="size-4" aria-hidden /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-11 w-11 text-red-600"
                          aria-label={`Delete emergency profile for ${p.personName}`}
                          onClick={() => setDeleteTarget(p)}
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

      <ProfileFormDialog
        open={formOpen || !!editTarget}
        profile={editTarget}
        qrOptions={qrs.data?.qrs ?? []}
        onOpenChange={(v) => {
          if (!v) {
            setFormOpen(false)
            setEditTarget(null)
          }
        }}
        onSaved={() => {
          refresh()
          qrs.refresh()
        }}
      />

      {/* Scanner preview: real preview endpoint when QR-linked, otherwise approved-fields card */}
      {previewTarget?.qr ? (
        <QrPreviewDialog
          qrId={previewTarget.qr.id}
          qrName={previewTarget.qr.name}
          open={previewOpen}
          onOpenChange={setPreviewOpen}
        />
      ) : previewTarget ? (
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="rounded-2xl sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">Scanner preview</DialogTitle>
              <DialogDescription>
                Preview shows approved fields only. Link a QR to see the exact live scan page.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl border border-line bg-muted/50 p-4 text-sm">
              <p className="font-semibold text-ink">{previewTarget.preferredName || previewTarget.personName}</p>
              <p className="mt-1 text-ink-soft">{RELATION_META[previewTarget.relation]?.label}</p>
              {previewTarget.instructions ? (
                <p className="mt-2 text-ink-soft">{previewTarget.instructions}</p>
              ) : null}
              {previewTarget.medicalAlertOn && previewTarget.medicalAlert ? (
                <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-red-700">
                  Medical: {previewTarget.medicalAlert}
                </p>
              ) : null}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete emergency profile for {deleteTarget?.personName}?</AlertDialogTitle>
            <AlertDialogDescription>
              The emergency card is removed permanently. Any QR linked to it will simply show the QR&apos;s own
              public fields, but emergency details will be gone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-red-600 text-white hover:bg-red-700"
              onClick={async (e) => {
                e.preventDefault()
                if (!deleteTarget) return
                try {
                  await apiDelete(`/api/emergency?id=${deleteTarget.id}`)
                  toast.success('Emergency profile deleted')
                  setDeleteTarget(null)
                  refresh()
                } catch (err) {
                  showErr(err)
                }
              }}
            >
              Delete profile
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ProfileFormDialog({
  open,
  profile,
  qrOptions,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  profile: EmergencyProfile | null
  qrOptions: Array<{ id: string; name: string; ref: string }>
  onOpenChange: (v: boolean) => void
  onSaved: () => void
}) {
  const editing = !!profile
  const [personName, setPersonName] = useState('')
  const [relation, setRelation] = useState('ADULT')
  const [preferredName, setPreferredName] = useState('')
  const [instructions, setInstructions] = useState('')
  const [language, setLanguage] = useState('en')
  const [contacts, setContacts] = useState<ContactRow[]>([{ name: '', phone: '', relation: '' }])
  const [medicalAlert, setMedicalAlert] = useState('')
  const [medicalAlertOn, setMedicalAlertOn] = useState(false)
  const [guardianApproved, setGuardianApproved] = useState(false)
  const [qrId, setQrId] = useState('none')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open) return
    setPersonName(profile?.personName ?? '')
    setRelation(profile?.relation ?? 'ADULT')
    setPreferredName(profile?.preferredName ?? '')
    setInstructions(profile?.instructions ?? '')
    setLanguage(profile?.language === 'hi' ? 'hi' : 'en')
    const saved = (() => {
      try {
        return JSON.parse(profile?.contacts || '[]') as ContactRow[]
      } catch {
        return []
      }
    })()
    setContacts(saved.length > 0 ? saved : [{ name: '', phone: '', relation: '' }])
    setMedicalAlert(profile?.medicalAlert ?? '')
    setMedicalAlertOn(!!profile?.medicalAlertOn)
    setGuardianApproved(!!profile?.guardianApproved)
    setQrId('none')
  }, [open, profile])

  const submit = async () => {
    if (personName.trim().length < 2) {
      toast.error('Person name needs at least 2 characters')
      return
    }
    if (medicalAlertOn && !medicalAlert.trim()) {
      toast.error('Write the medical alert text or switch it off')
      return
    }
    if (relation === 'CHILD' && !editing && !guardianApproved) {
      toast.error('Guardian approval is required for child profiles')
      return
    }
    const cleanContacts = contacts
      .filter((c) => c.name.trim() || c.phone.trim())
      .map((c) => ({ name: c.name.trim(), phone: c.phone.trim(), relation: c.relation.trim() || 'family' }))
    setBusy(true)
    const payload = {
      personName: personName.trim(),
      relation: relation as EmergencyProfile['relation'],
      preferredName: preferredName.trim(),
      instructions: instructions.trim(),
      language,
      contacts: JSON.stringify(cleanContacts),
      medicalAlert: medicalAlert.trim(),
      medicalAlertOn,
      guardianApproved: relation === 'CHILD' ? guardianApproved : false,
    }
    try {
      if (editing && profile) {
        await apiPatch('/api/emergency', {
          id: profile.id,
          ...payload,
          ...(qrId !== 'none' ? { qrId } : {}),
        })
        toast.success('Emergency profile updated')
      } else {
        const res = await apiPost<{ consentRecorded: boolean }>('/api/emergency', payload)
        toast.success('Emergency profile created')
        if (res.consentRecorded) toast.info('Guardian approval recorded')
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
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-lg thin-scroll">
        <DialogHeader>
          <DialogTitle className="font-display">{editing ? 'Edit emergency profile' : 'New emergency profile'}</DialogTitle>
          <DialogDescription>
            Only approved fields are shown to scanners. Contacts are always masked to their last 3 digits.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Person name" hint="Private - for your records.">
              <Input value={personName} onChange={(e) => setPersonName(e.target.value)} className="h-11" maxLength={80} />
            </Field>
            <Field label="Relation">
              <Select value={relation} onValueChange={setRelation}>
                <SelectTrigger className="h-11 w-full" aria-label="Relation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SELF">Myself</SelectItem>
                  <SelectItem value="CHILD">Child</SelectItem>
                  <SelectItem value="ELDER">Elder</SelectItem>
                  <SelectItem value="ADULT">Adult</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Preferred name" hint="Shown publicly if enabled.">
              <Input value={preferredName} onChange={(e) => setPreferredName(e.target.value)} className="h-11" maxLength={60} />
            </Field>
            <Field label="Page language">
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="h-11 w-full" aria-label="Page language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Instructions for the finder" hint="e.g. Please stay with them and call the first contact.">
            <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={3} maxLength={300} />
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium text-ink">Emergency contacts</p>
            <div className="space-y-2">
              {contacts.map((c, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <Input
                    value={c.name}
                    onChange={(e) => setContacts((rows) => rows.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)))}
                    placeholder="Name"
                    className="h-11 w-full sm:w-1/3"
                    maxLength={60}
                    aria-label={`Contact ${i + 1} name`}
                  />
                  <Input
                    value={c.phone}
                    onChange={(e) => setContacts((rows) => rows.map((r, j) => (j === i ? { ...r, phone: e.target.value } : r)))}
                    placeholder="Phone"
                    className="h-11 flex-1 sm:w-1/3"
                    maxLength={20}
                    aria-label={`Contact ${i + 1} phone`}
                  />
                  <Input
                    value={c.relation}
                    onChange={(e) => setContacts((rows) => rows.map((r, j) => (j === i ? { ...r, relation: e.target.value } : r)))}
                    placeholder="Relation"
                    className="h-11 w-full sm:w-1/4"
                    maxLength={30}
                    aria-label={`Contact ${i + 1} relation`}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 shrink-0 text-red-600"
                    aria-label={`Remove contact ${i + 1}`}
                    onClick={() => setContacts((rows) => (rows.length > 1 ? rows.filter((_, j) => j !== i) : [{ name: '', phone: '', relation: '' }]))}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                className="h-11"
                onClick={() => setContacts((rows) => [...rows, { name: '', phone: '', relation: '' }])}
              >
                <Plus className="size-4" aria-hidden /> Add contact
              </Button>
            </div>
          </div>

          <Field label="Medical alert" hint="Only shown when the toggle below is on.">
            <Input value={medicalAlert} onChange={(e) => setMedicalAlert(e.target.value)} className="h-11" maxLength={200} />
          </Field>
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <span className="text-sm font-medium text-red-700">Publish medical alert publicly</span>
              <Switch
                checked={medicalAlertOn}
                onCheckedChange={setMedicalAlertOn}
                aria-label="Publish medical alert publicly"
              />
            </div>
            <p className="text-xs text-red-600">This will be shown publicly during emergency scans.</p>
          </div>

          <Field label="Link QR identity" hint="Emergency-purpose QRs you own.">
            <Select value={qrId} onValueChange={setQrId}>
              <SelectTrigger className="h-11 w-full" aria-label="Linked QR">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{editing ? 'Keep current link' : 'No QR'}</SelectItem>
                {qrOptions.map((q) => (
                  <SelectItem key={q.id} value={q.id}>
                    {q.name} ({q.ref})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {relation === 'CHILD' ? (
            <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm text-ink">
              <Checkbox
                checked={guardianApproved}
                onCheckedChange={(v) => setGuardianApproved(v === true)}
                className="mt-1"
                aria-label="Guardian approval"
              />
              <span>I am the guardian and approve publishing this child&apos;s approved fields.</span>
            </label>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="liquid-btn liquid-btn-primary h-11" onClick={submit} disabled={busy}>
            {busy ? 'Saving...' : editing ? 'Save changes' : 'Create profile'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
