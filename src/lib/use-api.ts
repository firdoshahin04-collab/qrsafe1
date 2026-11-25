'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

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

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const doFetch = useCallback(async () => {
    if (!url) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(url, { credentials: 'same-origin' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok || body.ok === false) {
        throw new Error(body.error || `Request failed (${res.status})`)
      }
      if (mounted.current) setData(body.data as T)
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : 'Request failed')
    } finally {
      if (mounted.current) setLoading(false)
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
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) throw new Error(data.error || `Request failed (${res.status})`)
  return data.data as T
}

export const apiPost = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, 'POST', body)
export const apiPatch = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, 'PATCH', body)
export const apiDelete = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, 'DELETE', body)
export const apiGet = <T = unknown>(url: string) => apiSend<T>(url, 'GET')
