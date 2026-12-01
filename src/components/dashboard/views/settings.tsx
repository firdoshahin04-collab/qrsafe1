'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useThemeStore } from '@/store/theme-store'
import { apiPatch, useApi } from '@/lib/use-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ErrorPanel, ListSkeleton, PageHeader, SectionTitle, showErr, safeJsonParse } from '../ui'
import { Reveal3D } from '@/components/shared/reveal'
import { Accessibility, Languages, Moon, Sun, UserRoundCog } from 'lucide-react'

interface SettingsPayload {
  profile: { name: string; email: string; phone: string | null; language: string; marketingConsent: boolean }
  accessibility: Record<string, boolean>
  preferences: Record<string, unknown>
}

interface A11y {
  largeText: boolean
  highContrast: boolean
  reducedMotion: boolean
  simplifiedNav: boolean
}

const A11Y_DEFAULT: A11y = { largeText: false, highContrast: false, reducedMotion: false, simplifiedNav: false }

function applyA11y(a: A11y) {
  const root = document.documentElement
  root.classList.toggle('a11y-large-text', !!a.largeText)
  root.classList.toggle('a11y-high-contrast', !!a.highContrast)
  root.classList.toggle('a11y-reduced-motion', !!a.reducedMotion)
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

const PREF_FIELDS = [
  { key: 'channel_EMAIL', label: 'Email notifications' },
  { key: 'channel_SMS', label: 'SMS notifications' },
  { key: 'channel_PUSH', label: 'Push notifications' },
  { key: 'scanAlerts', label: 'Alert me on every scan' },
  { key: 'foundReports', label: 'Alert me on found reports' },
  { key: 'weeklyDigest', label: 'Weekly digest' },
]

export default function SettingsView() {
  const { data, error, loading, refresh } = useApi<SettingsPayload>('/api/settings')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState('en')
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [a11y, setA11y] = useState<A11y>(A11Y_DEFAULT)
  const [prefs, setPrefs] = useState<Record<string, boolean>>({})
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [busy, setBusy] = useState(false)
  const [savedOnce, setSavedOnce] = useState(false)

  // Apply persisted theme/a11y immediately on mount.
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('qrsafe_theme')
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme)
        applyTheme(savedTheme)
      }
      const savedA11y = localStorage.getItem('qrsafe_a11y')
      if (savedA11y) {
        const parsed = { ...A11Y_DEFAULT, ...JSON.parse(savedA11y) } as A11y
        setA11y(parsed)
        applyA11y(parsed)
      }
    } catch {}
  }, [])

  // Sync server values into local state once loaded.
  useEffect(() => {
    if (!data) return
    setName(data.profile.name ?? '')
    setPhone(data.profile.phone ?? '')
    setLanguage(data.profile.language === 'hi' ? 'hi' : 'en')
    setMarketingConsent(!!data.profile.marketingConsent)
    setPrefs(safeJsonParse<Record<string, boolean>>(JSON.stringify(data.preferences ?? {}), {}))
    if (!localStorage.getItem('qrsafe_a11y')) {
      const serverA11y: A11y = { ...A11Y_DEFAULT, ...data.accessibility }
      setA11y(serverA11y)
      applyA11y(serverA11y)
    }
  }, [data])

  const saveProfile = async () => {
    if (name.trim().length < 2) {
      toast.error('Name needs at least 2 characters')
      return
    }
    setBusy(true)
    try {
      await apiPatch('/api/settings', {
        name: name.trim(),
        phone: phone.trim(),
        language,
        marketingConsent,
      })
      toast.success('Profile saved')
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusy(false)
    }
  }

  const updateA11y = async (key: keyof A11y, value: boolean) => {
    const next = { ...a11y, [key]: value }
    setA11y(next)
    applyA11y(next)
    try {
      localStorage.setItem('qrsafe_a11y', JSON.stringify(next))
    } catch {}
    try {
      await apiPatch('/api/settings', { accessibility: JSON.stringify(next) })
      setSavedOnce(true)
    } catch (e) {
      showErr(e, 'Applied locally but could not save to your account')
    }
  }

  const updatePref = async (key: string, value: boolean) => {
    const next = { ...prefs, [key]: value }
    setPrefs(next)
    try {
      await apiPatch('/api/settings', { preferences: JSON.stringify(next) })
    } catch (e) {
      showErr(e)
    }
  }

  const updateTheme = async (t: 'light' | 'dark') => {
    setTheme(t)
    applyTheme(t)
    // Drive the ONE site-wide theme system (qrsafe-theme -> fx-mode) so the
    // marketing site, dashboard and scan page all follow this choice.
    useThemeStore.getState().setTheme(t === 'dark' ? 'night' : 'light')
    try {
      localStorage.setItem('qrsafe_theme', t)
    } catch {}
  }

  const updateLanguage = async (lang: string) => {
    setLanguage(lang)
    try {
      await apiPatch('/api/settings', { language: lang })
      toast.success(lang === 'hi' ? 'Language set to Hindi' : 'Language set to English')
    } catch (e) {
      showErr(e)
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Settings" />
        <ErrorPanel message={error} onRetry={refresh} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description={
          savedOnce
            ? 'Accessibility preferences apply instantly and are saved to your account.'
            : 'Profile, accessibility, notifications and appearance.'
        }
      />

      {loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <>
          {/* Profile */}
          <Reveal3D>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserRoundCog className="size-4" aria-hidden /> Profile
                </CardTitle>
              </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="settings-name" className="text-sm font-medium text-ink">Name</label>
                  <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" maxLength={80} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="settings-phone" className="text-sm font-medium text-ink">Phone</label>
                  <Input id="settings-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" maxLength={20} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-ink">Email</label>
                  <Input value={data?.profile.email ?? ''} disabled className="h-11" aria-label="Email (read only)" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-ink">Language</label>
                  <Select value={language} onValueChange={updateLanguage}>
                    <SelectTrigger aria-label="Language" className="h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="hi">Hindi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm text-ink">
                <span>
                  Marketing emails
                  <span className="block text-xs text-ink-soft">Product news only. Transactional mail is always sent.</span>
                </span>
                <Switch
                  checked={marketingConsent}
                  onCheckedChange={(v) => setMarketingConsent(v)}
                  aria-label="Marketing emails consent"
                />
              </label>
              <div className="flex justify-end">
                <Button className="liquid-btn liquid-btn-primary h-11" onClick={saveProfile} disabled={busy}>
                  {busy ? 'Saving...' : 'Save profile'}
                </Button>
              </div>
            </CardContent>
          </Card>
          </Reveal3D>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Accessibility */}
            <Reveal3D delay={0.05}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Accessibility className="size-4" aria-hidden /> Accessibility
                  </CardTitle>
                </CardHeader>
              <CardContent className="space-y-1">
                {(
                  [
                    { key: 'largeText', label: 'Larger text', hint: 'Bumps the base font size up.' },
                    { key: 'highContrast', label: 'High contrast', hint: 'Stronger text and border contrast.' },
                    { key: 'reducedMotion', label: 'Reduced motion', hint: 'Disables animations and transitions.' },
                    { key: 'simplifiedNav', label: 'Simplified navigation', hint: 'Flatter menus, fewer visual effects.' },
                  ] as Array<{ key: keyof A11y; label: string; hint: string }>
                ).map((row) => (
                  <div key={row.key} className="flex min-h-11 items-center justify-between gap-3 py-2">
                    <div>
                      <p className="text-sm font-medium text-ink">{row.label}</p>
                      <p className="text-xs text-ink-soft">{row.hint}</p>
                    </div>
                    <Switch
                      checked={a11y[row.key]}
                      onCheckedChange={(v) => updateA11y(row.key, v)}
                      aria-label={row.label}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
            </Reveal3D>

            {/* Appearance + notifications */}
            <div className="space-y-6">
              <Reveal3D delay={0.1}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">Appearance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <Button
                        variant={theme === 'light' ? 'default' : 'outline'}
                        className="h-11 flex-1 gap-2"
                        onClick={() => updateTheme('light')}
                        aria-pressed={theme === 'light'}
                      >
                        <Sun className="size-4" aria-hidden /> Light
                      </Button>
                      <Button
                        variant={theme === 'dark' ? 'default' : 'outline'}
                        className="h-11 flex-1 gap-2"
                        onClick={() => updateTheme('dark')}
                        aria-pressed={theme === 'dark'}
                      >
                        <Moon className="size-4" aria-hidden /> Dark
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Reveal3D>

              <Reveal3D delay={0.15}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Languages className="size-4" aria-hidden /> Notification preferences
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    <SectionTitle className="mb-1">Channels & events</SectionTitle>
                    {PREF_FIELDS.map((f) => (
                      <div key={f.key} className="flex min-h-11 items-center justify-between gap-3 py-1.5">
                        <span className="text-sm text-ink-soft">{f.label}</span>
                        <Switch
                          checked={!!prefs[f.key]}
                          onCheckedChange={(v) => updatePref(f.key, v)}
                          aria-label={f.label}
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </Reveal3D>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
