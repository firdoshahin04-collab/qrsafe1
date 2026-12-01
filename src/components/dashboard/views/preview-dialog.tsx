'use client'

import { useEffect, useState } from 'react'
import { apiGet } from '@/lib/use-api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Chip, VIS_FIELD_LABEL, showErr } from '../ui'
import { cn } from '@/lib/utils'
import { ExternalLink, ShieldCheck, TriangleAlert } from 'lucide-react'

interface PreviewData {
  state: string
  message?: string
  ref?: string
  profile?: {
    purposeLabel?: string
    fields: Record<string, unknown>
    customFields?: Array<{ key: string; label: string; value: string; section: string }>
    actions: Record<string, boolean>
  }
  emergency?: {
    personName?: string
    instructions?: string | null
    medicalAlert?: string | null
    contacts?: Array<{ name: string; relation: string; maskedPhone: string | null }>
  } | null
}

/**
 * Owner-only preview of exactly what a scanner sees.
 * Loads GET /api/qrs/[id]/preview (temporary token, never the bearer token).
 * The fetching content is mounted fresh on every open, so state resets naturally.
 */
export function QrPreviewDialog({
  qrId,
  qrName,
  open,
  onOpenChange,
}: {
  qrId: string
  qrName: string
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  if (!open) return null
  return <QrPreviewContent qrId={qrId} qrName={qrName} onOpenChange={onOpenChange} />
}

function QrPreviewContent({
  qrId,
  qrName,
  onOpenChange,
}: {
  qrId: string
  qrName: string
  onOpenChange: (v: boolean) => void
}) {
  const [data, setData] = useState<PreviewData | null>(null)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    apiGet<PreviewData>(`/api/qrs/${qrId}/preview`)
      .then((d) => {
        if (!cancelled) setData(d)
      })
      .catch((e) => {
        if (!cancelled) {
          setFailed(true)
          showErr(e, 'Preview unavailable')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [qrId])

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto rounded-2xl sm:max-w-md thin-scroll">
        <DialogHeader>
          <DialogTitle className="font-display">Scanner preview</DialogTitle>
          <DialogDescription>What a stranger sees when they scan {qrName}.</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-3" aria-hidden>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : failed || !data ? (
          <p className="text-sm text-ink-soft">Preview could not be loaded.</p>
        ) : data.state !== 'ACTIVE' ? (
          <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 p-4">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-orange-600" aria-hidden />
            <div>
              <p className="text-sm font-semibold text-orange-800">Scanner sees a notice</p>
              <p className="mt-1 text-sm text-orange-700">
                {data.message ?? `This identity is ${data.state.toLowerCase()}.`}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-muted/50 p-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <ShieldCheck className="size-3.5 text-brand" aria-hidden /> Approved fields only
              </p>
              <dl className="space-y-2">
                {Object.entries(data.profile?.fields ?? {}).length === 0 ? (
                  <p className="text-sm text-ink-soft">No public fields are enabled for this identity.</p>
                ) : (
                  Object.entries(data.profile?.fields ?? {}).map(([k, v]) => (
                    <div key={k} className="flex gap-2 text-sm">
                      <dt className="shrink-0 font-medium text-ink">{VIS_FIELD_LABEL[k] ?? k}:</dt>
                      <dd className="min-w-0 break-words text-ink-soft">
                        {k === 'photo' && typeof v === 'string' && v.startsWith('data:') ? (
                          <img src={v} alt="Item photo preview" className="h-20 w-20 rounded-lg object-cover" />
                        ) : (
                          String(v ?? '-')
                        )}
                      </dd>
                    </div>
                  ))
                )}
              </dl>
              {(data.profile?.customFields ?? []).length > 0 ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Detail sections</p>
                  <dl className="space-y-2">
                    {data.profile?.customFields?.map((f) => (
                      <div key={f.key} className="flex gap-2 text-sm">
                        <dt className="shrink-0 font-medium text-ink">{f.label}:</dt>
                        <dd className="min-w-0 break-words text-ink-soft">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {Object.entries(data.profile?.actions ?? {})
                  .filter(([, enabled]) => enabled)
                  .map(([k]) => (
                    <Chip key={k} tone="brand">
                      {k === 'foundReport' ? 'I found this' : k === 'secureMessage' ? 'Secure message' : k}
                    </Chip>
                  ))}
              </div>
            </div>

            {data.emergency ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-800">Emergency card shown to the finder</p>
                <p className="mt-1 text-sm text-red-700">Person: {data.emergency.personName}</p>
                {data.emergency.instructions ? (
                  <p className="mt-1 text-sm text-red-700">Instructions: {data.emergency.instructions}</p>
                ) : null}
                {data.emergency.medicalAlert ? (
                  <p className="mt-1 text-sm font-medium text-red-800">Medical: {data.emergency.medicalAlert}</p>
                ) : null}
                {(data.emergency.contacts ?? []).length > 0 ? (
                  <ul className="mt-2 space-y-1">
                    {data.emergency.contacts?.map((c, i) => (
                      <li key={i} className="text-xs text-red-700">
                        {c.name} ({c.relation}) - {c.maskedPhone ?? 'phone hidden'}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" className="liquid-btn liquid-btn-ghost h-11" onClick={() => onOpenChange(false)}>
            Close preview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function OpenPreviewButton({
  qrId,
  qrName,
  className,
}: {
  qrId: string
  qrName: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" className={cn('liquid-btn liquid-btn-ghost', className ?? 'h-11')} onClick={() => setOpen(true)}>
        <ExternalLink className="size-4" aria-hidden /> Preview public page
      </Button>
      <QrPreviewDialog qrId={qrId} qrName={qrName} open={open} onOpenChange={setOpen} />
    </>
  )
}
