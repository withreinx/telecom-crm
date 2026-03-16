'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type Keycloak from 'keycloak-js'
import type { UserRole } from '@/lib/types'
import { getKeycloak } from '@/lib/keycloak'
import { setApiToken } from '@/lib/api'

export interface AuthUser {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  displayName: string
  roles: string[]
  role: UserRole
  engineerId: string | null
}

interface AuthContextType {
  authenticated: boolean
  user: AuthUser | null
  token: string | undefined
  loading: boolean
  login: () => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  authenticated: false,
  user: null,
  token: undefined,
  loading: true,
  login: () => {},
  logout: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const keycloakRef = useRef<Keycloak | null>(null)

  useEffect(() => {
    const kc = getKeycloak()
    keycloakRef.current = kc

    kc.init({
      onLoad: 'login-required',
      checkLoginIframe: false,
      pkceMethod: 'S256',
    })
      .then((auth) => {
        setAuthenticated(auth)
        if (auth && kc.tokenParsed) {
          setApiToken(kc.token)
          setToken(kc.token)
          setUser(buildUser(kc.tokenParsed))
        }
      })
      .catch(() => {
        /* Keycloak init error — redirect to login */
      })
      .finally(() => setLoading(false))

    kc.onTokenExpired = () => {
      kc.updateToken(30)
        .then((refreshed) => {
          if (refreshed) {
            setApiToken(kc.token)
            setToken(kc.token)
            if (kc.tokenParsed) setUser(buildUser(kc.tokenParsed))
          }
        })
        .catch(() => kc.logout())
    }

    kc.onAuthRefreshSuccess = () => {
      setApiToken(kc.token)
      setToken(kc.token)
      if (kc.tokenParsed) setUser(buildUser(kc.tokenParsed))
    }
  }, [])

  const login = useCallback(() => keycloakRef.current?.login(), [])

  const logout = useCallback(async () => {
    const kc = keycloakRef.current
    if (!kc) return

    try {
      await kc.logout({
        redirectUri: typeof window !== 'undefined' ? window.location.origin : undefined,
      })
    } catch {
      // Fallback: clear local auth state and redirect to Keycloak logout
      kc.clearToken()
      setAuthenticated(false)
      setUser(null)
      setToken(undefined)
      setApiToken(undefined)
      if (typeof window !== 'undefined') {
        const url = process.env.NEXT_PUBLIC_KEYCLOAK_URL
        const realm = process.env.NEXT_PUBLIC_KEYCLOAK_REALM
        window.location.href = `${url}/realms/${realm}/protocol/openid-connect/logout`
      }
    }
  }, [])

  return (
    <AuthContext.Provider value={{ authenticated, user, token, loading, login, logout }}>
      {loading ? <LoadingScreen /> : children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

/* ── Helpers ─────────────────────────────────────────── */

function buildUser(tokenParsed: Record<string, unknown>): AuthUser {
  const realmRoles: string[] =
    (tokenParsed.realm_access as { roles?: string[] } | undefined)?.roles ?? []

  const role: UserRole = realmRoles.some(r => r.toUpperCase() === 'SUPERVISOR') ? 'supervisor' : 'engineer'

  const firstName = String(tokenParsed.given_name ?? '')
  const lastName = String(tokenParsed.family_name ?? '')
  const username = String(tokenParsed.preferred_username ?? '')
  const displayName = [firstName, lastName].filter(Boolean).join(' ') || username

  // Keycloak token attribute дотор engineer_id байвал авна
  const engineerId =
    typeof tokenParsed.engineerId === 'string' ? tokenParsed.engineerId : null

  return {
    id: String(tokenParsed.sub ?? ''),
    username,
    email: String(tokenParsed.email ?? ''),
    firstName,
    lastName,
    displayName,
    roles: realmRoles,
    role,
    engineerId,
  }
}

function LoadingScreen() {
  return (
    <div className="h-screen flex items-center justify-center bg-slate-900">
      <div className="flex flex-col items-center gap-4 text-white">
        <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400">Нэвтэрч байна...</p>
      </div>
    </div>
  )
}
