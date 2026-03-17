'use client'
import { useState, useCallback, useEffect } from 'react'
import type { Job, Engineer, UserRole, JobStatus, DeviceInfo, SerialResponse } from '@/lib/types'
import { apiFetch, fetchSerials } from '@/lib/api'
import { useWebSocket } from '@/lib/use-websocket'
import { toast } from 'sonner'
import JobDetailSheet from './job-detail-sheet'
import NewJobDialog from './new-job-dialog'
import JobsView from './views/jobs-view'
import OpenPoolView from './views/open-pool-view'
import MyJobsView from './views/my-jobs-view'
import EngineersView from './views/engineers-view'
import DashboardView from './views/dashboard-view'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import {
  LayoutDashboard, ClipboardList, Inbox, Users, User,
  Bell, Settings, ChevronDown, LogOut, Wifi
} from 'lucide-react'

type View = 'dashboard' | 'jobs' | 'pool' | 'engineers' | 'my-jobs'

const SUPERVISOR_VIEWS = [
  { id: 'dashboard' as View, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs' as View, label: 'Work Orders', icon: ClipboardList },
  { id: 'pool' as View, label: 'Open Pool', icon: Inbox },
  { id: 'engineers' as View, label: 'Engineers', icon: Users },
]

const ENGINEER_VIEWS = [
  { id: 'my-jobs' as View, label: 'My Jobs', icon: User },
  { id: 'pool' as View, label: 'Open Pool', icon: Inbox },
  { id: 'jobs' as View, label: 'All Orders', icon: ClipboardList },
]

export default function AppShell() {
  const { user, logout } = useAuth()

  const role: UserRole = user?.role ?? 'engineer'

  const [jobs, setJobs] = useState<Job[]>([])
  const [engineers, setEngineers] = useState<Engineer[]>([])
  const [loading, setLoading] = useState(true)
  const [activeView, setActiveView] = useState<View>(role === 'supervisor' ? 'dashboard' : 'my-jobs')
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [showNewJob, setShowNewJob] = useState(false)
  const [notifications, setNotifications] = useState(0)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const currentEngineer = engineers.find(
    e => e.id === user?.engineerId || e.name.toLowerCase() === user?.username?.toLowerCase()
  )
  const currentEngineerId = currentEngineer?.id ?? user?.engineerId ?? ''

  const views = role === 'supervisor' ? SUPERVISOR_VIEWS : ENGINEER_VIEWS

  const selectedJob = jobs.find(j => j.id === selectedJobId) || null

  const unassignedCount = jobs.filter(j => !j.assignedEngineerId && j.status === 'pending').length

  // ── Data fetching ─────────────────────────────────────────────────────

  const fetchJobs = useCallback(async () => {
    try {
      const data = await apiFetch<Job[]>(role === 'engineer' ? '/api/jobs/my' : '/api/jobs')
      setJobs(data)
    } catch {
      toast.error('Failed to refresh jobs')
    }
  }, [role])

  useEffect(() => {
    async function loadAll() {
      setLoading(true)
      try {
        const jobsPath = role === 'engineer' ? '/api/jobs/my' : '/api/jobs'
        const [jobsData, engineersData] = await Promise.all([
          apiFetch<Job[]>(jobsPath),
          apiFetch<Engineer[]>('/api/engineers'),
        ])
        setJobs(jobsData)
        setEngineers(engineersData)
      } catch (err) {
        console.error('Failed to load:', err)
        toast.error('Failed to load data. Is the backend running?')
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [role, currentEngineerId])

  // ── WebSocket (engineers only) ────────────────────────────────────────

  const handleJobUpdated = useCallback((jobId: string, updates: Partial<Job>) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, ...updates } : j))
  }, [])

  useWebSocket({
    engineerId: user?.engineerId ?? null,
    role,
    onJobAssigned: (customerName) => {
      toast.info(`New job assigned: ${customerName}`)
      setNotifications(n => n + 1)
    },
    onRefetch: fetchJobs,
    onJobUpdated: handleJobUpdated,
  })

  // ── Handlers ──────────────────────────────────────────────────────────

  const handleUpdateJob = useCallback((jobId: string, updates: Partial<Job>) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, ...updates } : j))
  }, [])

  const handleAssign = useCallback(async (jobId: string, engineerId: string, date: string, time: string) => {
    try {
      const updated = await apiFetch<Job>(`/api/jobs/${jobId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ engineerId, scheduledDate: date, scheduledTime: time }),
      })
      setJobs(prev => prev.map(j => j.id === jobId ? updated : j))
      setNotifications(n => n + 1)
    } catch {
      toast.error('Failed to assign job')
    }
  }, [])

  const handleSelfClaim = useCallback(async (jobId: string) => {
    const job = jobs.find(j => j.id === jobId)
    try {
      const updated = await apiFetch<Job>(`/api/jobs/${jobId}/self-claim`, { method: 'PATCH' })
      setJobs(prev => prev.map(j => j.id === jobId ? updated : j))
      toast.success(`✓ Job claimed: ${job?.customerName ?? jobId}`)
    } catch {
      toast.error('Failed to claim job')
    }
  }, [jobs])

  const handleStatusChange = useCallback(async (jobId: string, status: JobStatus) => {
    try {
      const updated = await apiFetch<Job>(`/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setJobs(prev => prev.map(j => j.id === jobId ? updated : j))
      toast.success('✓ Status updated')
    } catch {
      toast.error('Failed to update status')
    }
  }, [])

  const handleUpdateDevice = useCallback(async (jobId: string, device: Partial<DeviceInfo>) => {
    try {
      const updated = await apiFetch<Job>(`/api/jobs/${jobId}/device`, {
        method: 'PUT',
        body: JSON.stringify(device),
      })
      setJobs(prev => prev.map(j => j.id === jobId ? updated : j))
      toast.success('✓ Device info saved')
    } catch {
      toast.error('Failed to update device info')
    }
  }, [])

  const handleFetchSerials = useCallback(async (psId: string, serial?: string): Promise<SerialResponse[]> => {
    const email = user?.email ?? ''
    if (!email) {
      toast.error('User email not found')
      return []
    }
    try {
      return await fetchSerials(psId, email, serial)
    } catch {
      toast.error('Failed to fetch serials from inventory')
      return []
    }
  }, [user?.email])

  const handleToggleChecklist = useCallback(async (jobId: string, itemId: string) => {
    const job = jobs.find(j => j.id === jobId)
    const item = job?.checklist.find(c => c.id === itemId)
    if (!item) return
    // Optimistic update
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j,
      checklist: j.checklist.map(c => c.id === itemId ? { ...c, checked: !c.checked } : c)
    } : j))
    try {
      const updated = await apiFetch<Job>(`/api/jobs/${jobId}/checklist`, {
        method: 'PATCH',
        body: JSON.stringify({ itemId, checked: !item.checked }),
      })
      setJobs(prev => prev.map(j => j.id === jobId ? updated : j))
    } catch {
      // Revert optimistic update
      setJobs(prev => prev.map(j => j.id === jobId ? {
        ...j,
        checklist: j.checklist.map(c => c.id === itemId ? { ...c, checked: item.checked } : c)
      } : j))
      toast.error('Failed to update checklist')
    }
  }, [jobs])

  const handleCreateJob = useCallback(async (job: Job) => {
    try {
      const created = await apiFetch<Job>('/api/jobs', {
        method: 'POST',
        body: JSON.stringify(job),
      })
      setJobs(prev => [created, ...prev])
      setNotifications(n => n + 1)
    } catch {
      toast.error('Failed to create work order')
    }
  }, [])

  const handleNavChange = (view: View) => {
    setActiveView(view)
    setSidebarOpen(false)
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading work orders…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">

      {/* Top Header — always visible */}
      <header className="bg-slate-900 text-white flex items-center justify-between px-4 py-2.5 shrink-0 z-30">
        {/* Logo + brand */}
        <div className="flex items-center gap-2.5">
          {/* Mobile sidebar toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-1 rounded hover:bg-slate-700 transition-colors"
          >
            <div className="flex flex-col gap-1">
              <span className="w-4 h-0.5 bg-white block" />
              <span className="w-4 h-0.5 bg-white block" />
              <span className="w-4 h-0.5 bg-white block" />
            </div>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-sky-500 rounded-lg flex items-center justify-center">
              <Wifi size={14} className="text-white" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight">TeleoCRM</span>
              <span className="hidden sm:block text-xs text-slate-400 -mt-0.5">Engineer Portal</span>
            </div>
          </div>
        </div>

        {/* Right: Notifications + User */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setNotifications(0)}
            className="relative p-2 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Bell size={17} />
            {notifications > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {notifications > 9 ? '9+' : notifications}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <div className="w-6 h-6 bg-sky-500 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                {role === 'supervisor' ? 'SV' : currentEngineer?.initials || 'EN'}
              </div>
              <span className="text-xs font-medium hidden sm:block">{user?.displayName || user?.username}</span>
              <ChevronDown size={13} className="text-slate-400" />
            </button>
            {showUserMenu && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1 w-52">
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-800 truncate">{user?.displayName || user?.username}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                  <span className="inline-block mt-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide rounded bg-sky-100 text-sky-700">
                    {role}
                  </span>
                </div>
                <div className="border-t border-slate-100 mt-1">
                  <button
                    onClick={() => { setShowUserMenu(false); logout() }}
                    className="w-full text-left px-3 py-2 text-xs text-red-500 hover:bg-red-50 flex items-center gap-2 transition-colors"
                  >
                    <LogOut size={12} />Logout (Keycloak SSO)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Tab Bar (below header) */}
      <div className="lg:hidden bg-white border-b border-slate-200 flex shrink-0 overflow-x-auto no-scrollbar px-1">
        {views.map(v => {
          const Icon = v.icon
          const isActive = activeView === v.id
          const badge = v.id === 'pool' ? unassignedCount : 0
          return (
            <button
              key={v.id}
              onClick={() => handleNavChange(v.id)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-all relative shrink-0',
                isActive ? 'border-sky-500 text-sky-600 bg-sky-50/50' : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              <Icon size={14} />
              {v.label}
              {badge > 0 && (
                <span className="w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden">

        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-52 bg-slate-900 text-white shrink-0">
          <nav className="flex-1 px-2 py-3 space-y-0.5">
            {views.map(v => {
              const Icon = v.icon
              const isActive = activeView === v.id
              const badge = v.id === 'pool' ? unassignedCount : 0
              return (
                <button
                  key={v.id}
                  onClick={() => handleNavChange(v.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left',
                    isActive ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  )}
                >
                  <Icon size={16} />
                  {v.label}
                  {badge > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          <div className="p-2 border-t border-slate-800">
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
              <Settings size={16} />Settings
            </button>
          </div>
        </aside>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <>
            <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
            <aside className="fixed left-0 top-0 bottom-0 w-52 bg-slate-900 text-white z-40 flex flex-col lg:hidden"
              style={{ animation: 'slideInLeft 0.2s ease-out' }}>
              <div className="p-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-sky-500 rounded-lg flex items-center justify-center">
                    <Wifi size={14} className="text-white" />
                  </div>
                  <span className="font-bold text-sm">TeleoCRM</span>
                </div>
              </div>
              <nav className="flex-1 px-2 py-3 space-y-0.5">
                {views.map(v => {
                  const Icon = v.icon
                  const isActive = activeView === v.id
                  const badge = v.id === 'pool' ? unassignedCount : 0
                  return (
                    <button key={v.id} onClick={() => handleNavChange(v.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left',
                        isActive ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      )}>
                      <Icon size={16} />{v.label}
                      {badge > 0 && <span className="ml-auto bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">{badge}</span>}
                    </button>
                  )
                })}
              </nav>
            </aside>
          </>
        )}

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {activeView === 'dashboard' && (
            <DashboardView jobs={jobs} engineers={engineers} />
          )}
          {activeView === 'jobs' && (
            <JobsView
              jobs={jobs}
              engineers={engineers}
              role={role}
              currentEngineerId={currentEngineerId}
              onSelectJob={setSelectedJobId}
              onNewJob={() => setShowNewJob(true)}
            />
          )}
          {activeView === 'pool' && (
            <OpenPoolView
              jobs={jobs}
              engineers={engineers}
              role={role}
              currentEngineerId={currentEngineerId}
              onSelectJob={setSelectedJobId}
              onSelfClaim={handleSelfClaim}
            />
          )}
          {activeView === 'engineers' && (
            <EngineersView engineers={engineers} jobs={jobs} />
          )}
          {activeView === 'my-jobs' && (
            <MyJobsView
              jobs={jobs}
              engineer={currentEngineer}
              onSelectJob={setSelectedJobId}
            />
          )}
        </main>
      </div>

      {/* Job Detail Sheet */}
      {selectedJobId && (
        <JobDetailSheet
          job={selectedJob}
          engineers={engineers}
          role={role}
          currentEngineerId={currentEngineerId}
          onClose={() => setSelectedJobId(null)}
          onUpdateJob={handleUpdateJob}
          onAssign={handleAssign}
          onSelfClaim={handleSelfClaim}
          onStatusChange={handleStatusChange}
          onUpdateDevice={handleUpdateDevice}
          onToggleChecklist={handleToggleChecklist}
          onFetchSerials={handleFetchSerials}
        />
      )}

      {/* New Job Dialog */}
      {showNewJob && (
        <NewJobDialog
          engineers={engineers}
          onClose={() => setShowNewJob(false)}
          onSubmit={handleCreateJob}
        />
      )}

      {/* Click outside to close menus */}
      {showUserMenu && (
        <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
      )}
    </div>
  )
}
