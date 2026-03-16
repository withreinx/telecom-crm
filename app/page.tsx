import AppShell from '@/components/app-shell'
import AuthGuard from '@/components/auth-guard'

export default function Home() {
  return (
    <AuthGuard>
      <AppShell />
    </AuthGuard>
  )
}
