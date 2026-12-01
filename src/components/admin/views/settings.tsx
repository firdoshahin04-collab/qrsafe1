'use client'

import { useEffect, useMemo, useState } from 'react'
import { Globe, Loader2, Lock, Save, Settings2, TriangleAlert, Wrench } from 'lucide-react'
import { toast } from 'sonner'
import { Reveal, Reveal3D } from '@/components/shared/reveal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { apiPatch, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { useAdminSession } from '../context'
import { AdminPageHeader, LoadError, TableSkeleton } from '../kit'

interface SettingsData {
  settings: Record<string, string>
}

type FormValues = Record<string, string | boolean>

function toBool(value: string | undefined): boolean {
  return value === 'true'
}

function toRecord(values: FormValues): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(values)) {
    out[k] = typeof v === 'boolean' ? String(v) : v
  }
  return out
}

export default function SettingsView() {
  const { admin } = useAdminSession()
  const canManage = admin.permissions.includes('settings.manage')
  const { data, error, loading, refresh } = useApi<SettingsData>('/api/admin/settings')

  const [site, setSite] = useState<FormValues>({})
  const [access, setAccess] = useState<FormValues>({})
  const [system, setSystem] = useState<FormValues>({})
  const [savingKey, setSavingKey] = useState<string | null>(null)

  // Hydrate local form state whenever server settings arrive/change.
  useEffect(() => {
    if (!data?.settings) return
    const s = data.settings
    setSite({
      'site.name': s['site.name'] ?? '',
      'site.tagline': s['site.tagline'] ?? '',
      'site.supportEmail': s['site.supportEmail'] ?? '',
      'site.announcement': s['site.announcement'] ?? '',
      'site.announcement.enabled': toBool(s['site.announcement.enabled']),
    })
    setAccess({
      'registration.enabled': toBool(s['registration.enabled']),
      'commerce.enabled': toBool(s['commerce.enabled']),
    })
    setSystem({
      'maintenance.mode': toBool(s['maintenance.mode']),
      'status.message': s['status.message'] ?? '',
      'inventory.lowStockThreshold': s['inventory.lowStockThreshold'] ?? '',
    })
  }, [data])

  const dirty = useMemo(() => {
    if (!data?.settings) return { site: false, access: false, system: false }
    const compare = (form: FormValues): boolean => {
      return Object.entries(form).some(([k, v]) => {
        const current = typeof v === 'boolean' ? String(v) : v
        return (data.settings[k] ?? '') !== current
      })
    }
    return { site: compare(site), access: compare(access), system: compare(system) }
  }, [data, site, access, system])

  async function saveCard(key: 'site' | 'access' | 'system') {
    const form = key === 'site' ? site : key === 'access' ? access : system
    setSavingKey(key)
    try {
      await apiPatch('/api/admin/settings', { settings: toRecord(form) })
      toast.success('Settings saved and applied live')
      refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSavingKey(null)
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title="Settings" description="Platform-wide configuration." />
        <TableSkeleton rows={4} cols={3} />
      </div>
    )
  }

  if (error) return <LoadError message={error} onRetry={refresh} />

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Settings" description="Platform-wide configuration. Changes apply immediately." />

      {!canManage ? (
        <Reveal delay={0.05} y={12}>
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-mint/50 px-4 py-3 text-[13px] text-ink">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-strong" aria-hidden />
          <p>Read-only view. Only the platform owner (Super Admin) can change settings.</p>
        </div>
        </Reveal>
      ) : null}

      {/* Website */}
      <Reveal3D delay={0.08} lift={40} amount={10}>
      <section className="liquid-glass overflow-hidden rounded-xl" aria-label="Website settings">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Globe className="h-4 w-4 text-brand" aria-hidden />
          <h3 className="font-display text-sm font-semibold text-ink">Website</h3>
        </div>
        <div className="grid gap-4 px-4 py-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="site-name">Site name</Label>
            <Input
              id="site-name"
              value={String(site['site.name'] ?? '')}
              onChange={(e) => setSite((f) => ({ ...f, 'site.name': e.target.value }))}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="site-tagline">Tagline</Label>
            <Input
              id="site-tagline"
              value={String(site['site.tagline'] ?? '')}
              onChange={(e) => setSite((f) => ({ ...f, 'site.tagline': e.target.value }))}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="site-email">Support email</Label>
            <Input
              id="site-email"
              type="email"
              value={String(site['site.supportEmail'] ?? '')}
              onChange={(e) => setSite((f) => ({ ...f, 'site.supportEmail': e.target.value }))}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-3 md:col-span-3">
            <div className="space-y-1.5">
              <Label htmlFor="site-announcement">Announcement banner</Label>
              <Textarea
                id="site-announcement"
                value={String(site['site.announcement'] ?? '')}
                onChange={(e) => setSite((f) => ({ ...f, 'site.announcement': e.target.value }))}
                placeholder="e.g. Free shipping on all orders this week"
                className="min-h-16"
                disabled={!canManage}
              />
              <p className="text-xs text-ink-soft">Shown at the top of the public website.</p>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
              <div>
                <Label htmlFor="announcement-toggle">Announcement enabled</Label>
                <p className="text-xs text-ink-soft">Turn the banner on or off without editing its text.</p>
              </div>
              <Switch
                id="announcement-toggle"
                checked={site['site.announcement.enabled'] === true}
                onCheckedChange={(checked) => setSite((f) => ({ ...f, 'site.announcement.enabled': checked }))}
                disabled={!canManage}
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end border-t border-line px-4 py-3">
          <Button
            size="sm"
            className="liquid-btn liquid-btn-primary h-9"
            disabled={!canManage || !dirty.site || savingKey === 'site'}
            onClick={() => saveCard('site')}
          >
            {savingKey === 'site' ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            Save website settings
          </Button>
        </div>
      </section>
      </Reveal3D>

      {/* Access control */}
      <Reveal3D delay={0.18} lift={40} amount={10}>
      <section className="liquid-glass overflow-hidden rounded-xl" aria-label="Access control settings">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Settings2 className="h-4 w-4 text-brand" aria-hidden />
          <h3 className="font-display text-sm font-semibold text-ink">Access control</h3>
        </div>
        <div className="grid gap-4 px-4 py-4 md:grid-cols-2">
          <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
            <div>
              <Label htmlFor="reg-toggle">Public registration</Label>
              <p className="text-xs text-ink-soft">Allow new customers to create accounts.</p>
            </div>
            <Switch
              id="reg-toggle"
              checked={access['registration.enabled'] === true}
              onCheckedChange={(checked) => setAccess((f) => ({ ...f, 'registration.enabled': checked }))}
              disabled={!canManage}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
            <div>
              <Label htmlFor="commerce-toggle">Commerce</Label>
              <p className="text-xs text-ink-soft">Enable the store, checkout and order pipeline.</p>
            </div>
            <Switch
              id="commerce-toggle"
              checked={access['commerce.enabled'] === true}
              onCheckedChange={(checked) => setAccess((f) => ({ ...f, 'commerce.enabled': checked }))}
              disabled={!canManage}
            />
          </div>
        </div>
        <div className="flex justify-end border-t border-line px-4 py-3">
          <Button
            size="sm"
            className="liquid-btn liquid-btn-primary h-9"
            disabled={!canManage || !dirty.access || savingKey === 'access'}
            onClick={() => saveCard('access')}
          >
            {savingKey === 'access' ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            Save access control
          </Button>
        </div>
      </section>
      </Reveal3D>

      {/* System */}
      <Reveal3D delay={0.28} lift={40} amount={10}>
      <section className="liquid-glass overflow-hidden rounded-xl" aria-label="System settings">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Wrench className="h-4 w-4 text-brand" aria-hidden />
          <h3 className="font-display text-sm font-semibold text-ink">System</h3>
        </div>
        <div className="space-y-4 px-4 py-4">
          <div className="flex items-start justify-between gap-4 rounded-lg border border-warn/40 bg-orange-50 px-3.5 py-3">
            <div>
              <Label htmlFor="maint-toggle" className="flex items-center gap-1.5 text-orange-900">
                <TriangleAlert className="h-3.5 w-3.5 text-warn" aria-hidden /> Maintenance mode
              </Label>
              <p className="mt-0.5 text-xs text-orange-800/80">
                Disables new sign-ins and checkout platform-wide. Administrators and signed-in dashboards keep working.
              </p>
            </div>
            <Switch
              id="maint-toggle"
              checked={system['maintenance.mode'] === true}
              onCheckedChange={(checked) => setSystem((f) => ({ ...f, 'maintenance.mode': checked }))}
              disabled={!canManage}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status-message">Status message</Label>
            <Input
              id="status-message"
              placeholder="e.g. Scheduled maintenance on Sunday 02:00-03:00 IST"
              value={String(system['status.message'] ?? '')}
              onChange={(e) => setSystem((f) => ({ ...f, 'status.message': e.target.value }))}
              disabled={!canManage}
            />
            <p className="text-xs text-ink-soft">Shown on the public status page while maintenance is active.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="low-stock-threshold">Low stock threshold</Label>
            <Input
              id="low-stock-threshold"
              inputMode="numeric"
              value={String(system['inventory.lowStockThreshold'] ?? '')}
              onChange={(e) => setSystem((f) => ({ ...f, 'inventory.lowStockThreshold': e.target.value }))}
              placeholder="10"
              disabled={!canManage}
            />
            <p className="text-xs text-ink-soft">
              Alert inventory when stock falls to this level or below.
            </p>
          </div>
        </div>
        <div className="flex justify-end border-t border-line px-4 py-3">
          <Button
            size="sm"
            className="liquid-btn liquid-btn-primary h-9"
            disabled={!canManage || !dirty.system || savingKey === 'system'}
            onClick={() => saveCard('system')}
          >
            {savingKey === 'system' ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            Save system settings
          </Button>
        </div>
      </section>
      </Reveal3D>
    </div>
  )
}
