import Keycloak from 'keycloak-js'

let keycloakInstance: Keycloak | null = null

export function getKeycloak(): Keycloak {
  if (typeof window === 'undefined') throw new Error('Keycloak is client-side only')
  if (!keycloakInstance) {
    keycloakInstance = new Keycloak({
      url: process.env.NEXT_PUBLIC_KEYCLOAK_URL!,
      realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM!,
      clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID!,
    })
  }
  return keycloakInstance
}

export function getToken(): string | undefined {
  if (typeof window === 'undefined') return undefined
  return keycloakInstance?.token
}

export function getEngineerId(): string | null {
  if (typeof window === 'undefined') return null
  const parsed = keycloakInstance?.tokenParsed as Record<string, unknown> | undefined
  return typeof parsed?.engineerId === 'string' ? parsed.engineerId : null
}

export function getRole(): 'supervisor' | 'engineer' {
  if (typeof window === 'undefined') return 'engineer'
  const parsed = keycloakInstance?.tokenParsed as Record<string, unknown> | undefined
  const roles = (parsed?.realm_access as { roles?: string[] } | undefined)?.roles ?? []
  return roles.some(r => r.toUpperCase() === 'SUPERVISOR') ? 'supervisor' : 'engineer'
}

export function getUserName(): string {
  if (typeof window === 'undefined') return ''
  const parsed = keycloakInstance?.tokenParsed as Record<string, unknown> | undefined
  return String(parsed?.preferred_username ?? '')
}
