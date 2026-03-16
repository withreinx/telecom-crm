'use client'

import { useEffect, useRef } from 'react'
import { useAuth } from '@/lib/auth-context'
import { getKeycloak } from '@/lib/keycloak'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { loading, authenticated } = useAuth()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!authenticated) return

    // Proactively refresh token every 30 s (keeping at least 60 s validity)
    intervalRef.current = setInterval(() => {
      try {
        const kc = getKeycloak()
        kc.updateToken(60).catch(() => kc.logout())
      } catch {
        // Keycloak not yet initialised — auth-context handles the first init
      }
    }, 30_000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [authenticated])

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-900">
        <div className="flex flex-col items-center gap-4 text-white">
          <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-400">Connecting…</p>
        </div>
      </div>
    )
  }

  if (!authenticated) return null

  return <>{children}</>
}
