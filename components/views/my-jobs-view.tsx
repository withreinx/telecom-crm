'use client'
import type { Job, Engineer } from '@/lib/types'
import { StatusBadge } from '../badges'
import { cn, formatDate, formatTime, isOverdue } from '@/lib/utils'
import { MapPin, Phone, AlertTriangle, Clock, CheckSquare } from 'lucide-react'

interface Props {
  jobs: Job[]
  engineer: Engineer | undefined
  onSelectJob: (id: string) => void
}

export default function MyJobsView({ jobs, engineer, onSelectJob }: Props) {
  const myJobs = jobs.filter(j => j.assignedEngineerId === engineer?.id && j.status !== 'cancelled')
  const active = myJobs.filter(j => j.status === 'in-progress')
  const upcoming = myJobs.filter(j => j.status === 'assigned')
  const onHold = myJobs.filter(j => j.status === 'on-hold')
  const done = myJobs.filter(j => j.status === 'completed')

  return (
    <div className="flex flex-col h-full">
      {/* Engineer header */}
      <div className="px-4 pt-4 pb-4 bg-white border-b border-slate-100">
        {engineer && (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full text-white flex items-center justify-center font-bold shrink-0"
              style={{ background: engineer.color }}>
              {engineer.initials}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{engineer.name}</p>
              <p className="text-xs text-slate-400">{engineer.zone} · {engineer.specialization}</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-lg font-bold text-slate-900">{myJobs.length}</p>
              <p className="text-xs text-slate-400">My Jobs</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Active Now */}
        {active.length > 0 && (
          <Section title="Active Now" count={active.length} accent="amber">
            {active.map(job => <JobCard key={job.id} job={job} onSelect={onSelectJob} highlight />)}
          </Section>
        )}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <Section title="Upcoming" count={upcoming.length} accent="blue">
            {upcoming.map(job => <JobCard key={job.id} job={job} onSelect={onSelectJob} />)}
          </Section>
        )}

        {/* On Hold */}
        {onHold.length > 0 && (
          <Section title="On Hold" count={onHold.length} accent="slate">
            {onHold.map(job => <JobCard key={job.id} job={job} onSelect={onSelectJob} />)}
          </Section>
        )}

        {/* Completed */}
        {done.length > 0 && (
          <Section title="Completed" count={done.length} accent="green">
            {done.map(job => <JobCard key={job.id} job={job} onSelect={onSelectJob} />)}
          </Section>
        )}

        {myJobs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <CheckSquare size={24} className="text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-600 mb-1">No jobs assigned yet</p>
            <p className="text-xs text-slate-400">Check the Open Pool to claim available jobs</p>
          </div>
        )}
      </div>
    </div>
  )
}

function Section({ title, count, accent, children }: {
  title: string; count: number; accent: string; children: React.ReactNode
}) {
  const colors: Record<string, string> = {
    amber: 'text-amber-700 bg-amber-50 border-amber-200',
    blue: 'text-blue-700 bg-blue-50 border-blue-200',
    green: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    slate: 'text-slate-600 bg-slate-100 border-slate-300',
  }
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{title}</h3>
        <span className={cn('text-xs px-1.5 py-0 rounded-full border font-semibold', colors[accent])}>{count}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function JobCard({ job, onSelect, highlight }: { job: Job; onSelect: (id: string) => void; highlight?: boolean }) {
  const overdue = isOverdue(job.slaDeadline) && job.status !== 'completed'
  const done = job.checklist.filter(c => c.checked).length
  const total = job.checklist.length

  return (
    <button
      onClick={() => onSelect(job.id)}
      className={cn(
        'w-full text-left rounded-xl border p-4 transition-all hover:shadow-sm active:scale-[0.99]',
        highlight
          ? 'bg-amber-50 border-amber-200'
          : job.status === 'completed'
          ? 'bg-slate-50 border-slate-200'
          : 'bg-white border-slate-200'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <span className="font-mono text-xs text-slate-400">{job.id}</span>
          <p className="text-sm font-semibold text-slate-900 truncate">{job.customerName}</p>
        </div>
        <StatusBadge status={job.status} />
      </div>

      <div className="space-y-1">
        <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
          <MapPin size={11} className="shrink-0" />{job.address.split(',').slice(0, 2).join(',')}
        </p>
        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <Clock size={11} className="shrink-0" />
          {formatDate(job.scheduledDate)} · {formatTime(job.scheduledTime)}
          {overdue && <span className="ml-auto text-red-500 font-semibold flex items-center gap-0.5"><AlertTriangle size={10} />Overdue</span>}
        </p>
      </div>

      {/* Checklist progress */}
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all', job.status === 'completed' ? 'bg-emerald-500' : 'bg-sky-500')}
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-slate-400 font-medium shrink-0">{done}/{total}</span>
      </div>
    </button>
  )
}
