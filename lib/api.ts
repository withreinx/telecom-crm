import { getToken } from './keycloak'

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''

// Module-level token store — set by AuthProvider after login/refresh
let _token: string | undefined

export function setApiToken(token: string | undefined) {
  _token = token
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = _token ?? getToken()

  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    let errorBody: unknown
    try {
      errorBody = await response.json()
    } catch {
      errorBody = { message: response.statusText }
    }
    throw errorBody
  }

  // 204 No Content
  if (response.status === 204) return undefined as unknown as T

  return response.json() as Promise<T>
}
