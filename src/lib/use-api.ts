'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/* ------------------------------------------------------------------ */
/* Session token store                                                 */
/*                                                                     */
/* Primary auth channel is the HttpOnly session cookie. Inside         */
/* embedded previews (iframes) browsers may withhold cookies, so the   */
/* client also keeps the session token in localStorage and sends it    */
/* as `Authorization: Bearer <token>` on every call. Both channels     */
/* resolve the same server-side session.                              */
/* ------------------------------------------------------------------ */

const TOKEN_KEY = 'qrsafe_session_token'

export function storeSessionToken(token: string | null | undefined) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable - cookie-only mode */
  }
}

export function readSessionToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function clearSessionToken() {
  storeSessionToken(null)
}

/** Internal fetch that always carries credentials + bearer fallback. */
async function authedFetch(url: string, init: RequestInit): Promise<Response> {
  const token = readSessionToken()
  const headers = new Headers(init.headers || {})
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`)
  if (init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  headers.set('X-Requested-With', 'fetch')
  const res = await fetch(url, { ...init, headers, credentials: 'same-origin' })
  // Session-expiry broadcast: every 401 clears the stale local token and
  // notifies the shell so the user lands back on a fresh sign-in instead of
  // staring at endless "Try again" panels (owner-reported dead-end).
  if (res.status === 401 && typeof window !== 'undefined') {
    clearSessionToken()
    window.dispatchEvent(new CustomEvent('qrsafe:unauthorized'))
  }
  return res
}

export interface ApiState<T> {
  data: T | null
  error: string | null
  loading: boolean
  refresh: () => void
}

/** Tiny consistent fetch hook shared by dashboard / admin / scan views. */
export function useApi<T = unknown>(url: string | null): ApiState<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!url)
  const [tick, setTick] = useState(0)
  const mounted = useRef(true)
  // Sequence guard: rapid URL/filter changes must never let a STALE response
  // overwrite fresher data (out-of-order resolution race).
  const seq = useRef(0)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const doFetch = useCallback(async () => {
    if (!url) return
    const mySeq = ++seq.current
    setLoading(true)
    setError(null)
    try {
      const res = await authedFetch(url, { method: 'GET' })
      const body = await res.json().catch(() => ({}))
      if (seq.current !== mySeq || !mounted.current) return
      if (!res.ok || body.ok === false) {
        throw new Error(body.error || `Request failed (${res.status})`)
      }
      setData(body.data as T)
    } catch (e) {
      if (seq.current !== mySeq || !mounted.current) return
      setError(e instanceof Error ? e.message : 'Request failed')
    } finally {
      if (seq.current === mySeq && mounted.current) setLoading(false)
    }
  }, [url])

  useEffect(() => {
    doFetch()
  }, [doFetch, tick])

  const refresh = useCallback(() => setTick((t) => t + 1), [])
  return { data, error, loading, refresh }
}

/** POST/PATCH/DELETE helper that throws readable errors. */
export async function apiSend<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await authedFetch(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) throw new Error(data.error || `Request failed (${res.status})`)
  return data.data as T
}

/**
 * Authenticated binary download (QR images). Uses fetch + blob so the
 * Authorization header rides along even when cookies are withheld.
 */
export async function authDownload(url: string, filename: string) {
  // QR downloads encode {origin}/?scan=<token> into the image. We pass the
  // BROWSER's own origin so the server embeds a URL that is guaranteed
  // reachable from the owner's phone (never http://localhost:3000 behind a
  // gateway - owner-reported bug).
  let target = url
  if (typeof window !== 'undefined' && !url.includes('origin=')) {
    const sep = url.includes('?') ? '&' : '?'
    target = `${url}${sep}origin=${encodeURIComponent(window.location.origin)}`
  }
  const res = await authedFetch(target, { method: 'GET' })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Download failed (${res.status})`)
  }
  const blob = await res.blob()
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000)
}

export const apiPost = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, 'POST', body)
export const apiPatch = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, 'PATCH', body)
export const apiDelete = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, 'DELETE', body)
export const apiGet = <T = unknown>(url: string) => apiSend<T>(url, 'GET')
