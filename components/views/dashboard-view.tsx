'use client'
import type { Job, Engineer } from '@/lib/types'
import { cn, formatDateTime } from '@/lib/utils'
import { CheckCircle2, Clock, AlertTriangle, Users, Zap, TrendingUp } from 'lucide-react'

interface Props {
  jobs: Job[]
  engineers: Engineer[]
}

export default function DashboardView({ jobs, engineers }: Props) {
  const active = jobs.filter(j => j.status === 'in-progress').length
  const pending = jobs.filter(j => j.status === 'pending').length
  const assigned = jobs.filter(j => j.status === 'assigned').length
  const completed = jobs.filter(j => j.status === 'completed').length
  const onHold = jobs.filter(j => j.status === 'on-hold').length
  const overdue = jobs.filter(j =>
    !['completed', 'cancelled'].includes(j.status) &&
    new Date(j.slaDeadline) < new Date()
  ).length

  const todayStr = new Date().toISOString().split('T')[0]
  const todayJobs = jobs.filter(j => j.scheduledDate === todayStr && j.status !== 'cancelled')
    .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime))

  // Engineer workload
  const engWorkload = engineers.map(e => ({
    ...e,
    jobs: jobs.filter(j => j.assignedEngineerId === e.id && !['completed', 'cancelled'].includes(j.status)).length,
    completed: jobs.filter(j => j.assignedEngineerId === e.id && j.status === 'completed').length,
  })).filter(e => e.status !== 'off-duty').slice(0, 6)

  const maxJobs = Math.max(...engWorkload.map(e => e.jobs), 1)

  // Recent activity across all jobs
  const recentActivity = jobs
    .flatMap(j => j.activityLog.map(a => ({ ...a, jobId: j.id, customerName: j.customerName })))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8)

  const stats = [
    { label: 'In Progress', value: active, icon: <Zap size={16} />, color: 'bg-amber-50 text-amber-600', border: 'border-amber-200' },
    { label: 'Assigned', value: assigned, icon: <Users size={16} />, color: 'bg-blue-50 text-blue-600', border: 'border-blue-200' },
    { label: 'Pending', value: pending, icon: <Clock size={16} />, color: 'bg-slate-50 text-slate-600', border: 'border-slate-200' },
    { label: 'Completed', value: completed, icon: <CheckCircle2 size={16} />, color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-200' },
    { label: 'On Hold', value: onHold, icon: <Clock size={16} />, color: 'bg-orange-50 text-orange-600', border: 'border-orange-200' },
    { label: 'Overdue', value: overdue, icon: <AlertTriangle size={16} />, color: 'bg-red-50 text-red-600', border: 'border-red-200' },
  ]

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-5">
      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3">
        {stats.map(s => (
          <div key={s.label} className={cn('rounded-xl border p-3 flex flex-col gap-1', s.color, s.border)}>
            <div className="flex items-center justify-between">
              {s.icon}
            </div>
            <p className="text-2xl font-bold leading-none mt-1">{s.value}</p>
            <p className="text-xs font-medium opacity-80">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Today's Schedule */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Today's Schedule</h3>
            <span className="text-xs text-slate-400">{todayJobs.length} jobs</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {todayJobs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No jobs scheduled today</p>
            ) : (
              todayJobs.map(job => {
                const eng = engineers.find(e => e.id === job.assignedEngineerId)
                const statusColors: Record<string, string> = {
                  'in-progress': 'bg-amber-400',
                  'assigned': 'bg-blue-400',
                  'completed': 'bg-emerald-400',
                  'on-hold': 'bg-orange-400',
                  'pending': 'bg-slate-300',
                }
                return (
                  <div key={job.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="flex flex-col items-center shrink-0 w-10">
                      <span className="text-xs font-semibold text-slate-700">{job.scheduledTime}</span>
                    </div>
                    <div className={cn('w-1 h-8 rounded-full shrink-0', statusColors[job.status] || 'bg-slate-300')} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{job.customerName}</p>
                      <p className="text-xs text-slate-400 truncate">{job.serviceType}</p>
                    </div>
                    {eng && (
                      <div className="w-6 h-6 rounded-full text-white flex items-center justify-center text-[9px] font-bold shrink-0"
                        style={{ background: eng.color }}>
                        {eng.initials}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Engineer Workload */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">Engineer Workload</h3>
          </div>
          <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
            {engWorkload.map(eng => (
              <div key={eng.id} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{ background: eng.color }}>
                  {eng.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-medium text-slate-700 truncate">{eng.name.split(' ')[0]}</p>
                    <span className="text-xs text-slate-500 shrink-0 ml-1">{eng.jobs} active</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(eng.jobs / maxJobs) * 100}%`,
                        background: eng.color,
                        opacity: 0.8
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-800">Recent Activity</h3>
        </div>
        <div className="divide-y divide-slate-50 max-h-56 overflow-y-auto">
          {recentActivity.map((entry, i) => {
            const typeColor: Record<string, string> = {
              create: 'bg-slate-400',
              assign: 'bg-blue-400',
              claim: 'bg-violet-400',
              status: 'bg-amber-400',
              device: 'bg-sky-400',
              note: 'bg-slate-400',
            }
            return (
              <div key={`${entry.id}-${i}`} className="flex items-start gap-3 px-4 py-2.5">
                <div className={cn('w-2 h-2 rounded-full shrink-0 mt-1.5', typeColor[entry.type] || 'bg-slate-400')} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700">{entry.action}</p>
                  <p className="text-xs text-slate-400">{entry.customerName} · {entry.actor}</p>
                </div>
                <span className="text-xs text-slate-300 shrink-0">{formatDateTime(entry.timestamp)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
