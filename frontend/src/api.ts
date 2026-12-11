import { createClient } from '@supabase/supabase-js'

const { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_API_URL } = import.meta.env
const configured = [VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_API_URL].filter(Boolean).length
export const preview = configured === 0 && import.meta.env.DEV
export const configurationMissing = configured !== 3 && !preview
export const auth = configured === 3 ? createClient(VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) : null

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function api<T>(path: string, token?: string, body?: object, signal?: AbortSignal, method = body ? 'POST' : 'GET'): Promise<T> {
  if (!VITE_API_URL) throw new Error('The API has not been configured.')
  const multipart = body instanceof FormData
  const response = await fetch(VITE_API_URL.replace(/\/$/, '') + path, {
    method,
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}),
    },
    body: multipart ? body : body ? JSON.stringify(body) : undefined,
    signal: signal ?? AbortSignal.timeout(12000),
  })
  if (!response.ok) {
    if (response.status === 401) throw new ApiError('Your session expired. Sign in again.', 401)
    if (response.status === 403) throw new ApiError('Your account does not have access to this operation.', 403)
    if (response.status === 404) throw new ApiError('This item is unavailable.', 404)
    if (response.status === 429) throw new Error('Too many requests. Try again shortly.')
    if (response.status >= 500) throw new Error('The service is temporarily unavailable. Try again shortly.')
    const problem = await response.json().catch(() => ({}))
    throw new ApiError(problem.detail ?? problem.error ?? problem.title ?? 'The request could not be completed.', response.status)
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}

export type Program = { id: string; name: string; description: string; destinationUrl: string | null; photoUrl?: string | null }

export function money(minor: number, currency: string) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency }).format(minor / 100)
}
export function date(value: string) {
  return new Date(value).toLocaleDateString('en-GH', { year: 'numeric', month: 'short', day: 'numeric' })
}
export function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.'
}

