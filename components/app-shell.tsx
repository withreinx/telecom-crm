'use client'
import { useState, useCallback } from 'react'
import type { Job, Engineer, UserRole, JobStatus, DeviceInfo } from '@/lib/types'
import { ENGINEERS, INITIAL_JOBS } from '@/lib/mock-data'
import { generateActivityId } from '@/lib/utils'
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
  // Keycloak token дахь engineer_id эсвэл username-аар engineer хайна
  const currentEngineer = ENGINEERS.find(
    e => e.id === user?.engineerId || e.name.toLowerCase() === user?.username?.toLowerCase()
  )
  const currentEngineerId = currentEngineer?.id ?? ''

  const [jobs, setJobs] = useState<Job[]>(INITIAL_JOBS)
  const [engineers] = useState<Engineer[]>(ENGINEERS)
  const [activeView, setActiveView] = useState<View>(role === 'supervisor' ? 'dashboard' : 'my-jobs')
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [showNewJob, setShowNewJob] = useState(false)
  const [notifications, setNotifications] = useState(3)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const views = role === 'supervisor' ? SUPERVISOR_VIEWS : ENGINEER_VIEWS

  const selectedJob = jobs.find(j => j.id === selectedJobId) || null

  const unassignedCount = jobs.filter(j => !j.assignedEngineerId && j.status === 'pending').length

  const addLog = useCallback((jobId: string, action: string, actor: string, type: Job['activityLog'][0]['type']) => {
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j,
      activityLog: [...j.activityLog, {
        id: generateActivityId(),
        timestamp: new Date().toISOString(),
        action, actor, type
      }]
    } : j))
  }, [])

  const handleUpdateJob = useCallback((jobId: string, updates: Partial<Job>) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, ...updates } : j))
  }, [])

  const handleAssign = useCallback((jobId: string, engineerId: string, date: string, time: string) => {
    const eng = engineers.find(e => e.id === engineerId)
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j,
      assignedEngineerId: engineerId,
      status: 'assigned',
      scheduledDate: date || j.scheduledDate,
      scheduledTime: time || j.scheduledTime,
      activityLog: [...j.activityLog, {
        id: generateActivityId(),
        timestamp: new Date().toISOString(),
        action: `Assigned to ${eng?.name || 'Engineer'}`,
        actor: role === 'supervisor' ? 'Supervisor' : 'You',
        type: 'assign'
      }]
    } : j))
    setNotifications(n => n + 1)
  }, [engineers, role])

  const handleSelfClaim = useCallback((jobId: string) => {
    const eng = engineers.find(e => e.id === currentEngineerId)
    if (!eng) return
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j,
      assignedEngineerId: currentEngineerId,
      status: 'assigned',
      activityLog: [...j.activityLog, {
        id: generateActivityId(),
        timestamp: new Date().toISOString(),
        action: `Self-assigned by ${eng.name}`,
        actor: eng.name,
        type: 'claim'
      }]
    } : j))
  }, [currentEngineerId, engineers])

  const handleStatusChange = useCallback((jobId: string, status: JobStatus) => {
    const actor = role === 'supervisor' ? 'Supervisor' : currentEngineer?.name || 'Engineer'
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j, status,
      activityLog: [...j.activityLog, {
        id: generateActivityId(),
        timestamp: new Date().toISOString(),
        action: `Status changed to ${status.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}`,
        actor, type: 'status'
      }]
    } : j))
  }, [role, currentEngineer])

  const handleUpdateDevice = useCallback((jobId: string, device: Partial<DeviceInfo>) => {
    const actor = currentEngineer?.name || 'Supervisor'
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j,
      device: { ...j.device, ...device },
      activityLog: [...j.activityLog, {
        id: generateActivityId(),
        timestamp: new Date().toISOString(),
        action: device.serialNumber ? `Device info updated — SN: ${device.serialNumber}` : 'Device information updated',
        actor, type: 'device'
      }]
    } : j))
  }, [currentEngineer])

  const handleToggleChecklist = useCallback((jobId: string, itemId: string) => {
    setJobs(prev => prev.map(j => j.id === jobId ? {
      ...j,
      checklist: j.checklist.map(c => c.id === itemId ? { ...c, checked: !c.checked } : c)
    } : j))
  }, [])

  const handleCreateJob = useCallback((job: Job) => {
    setJobs(prev => [job, ...prev])
    setNotifications(n => n + 1)
  }, [])

  const handleNavChange = (view: View) => {
    setActiveView(view)
    setSidebarOpen(false)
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
        <div className="fixed inset-0 z-30" onClick={() => setShowUserMenu(false)} />
      )}
    </div>
  )
}
