'use client'
import type { Job, Engineer, UserRole } from '@/lib/types'
import { PriorityBadge } from '../badges'
import { cn, formatDate, formatTime } from '@/lib/utils'
import { MapPin, Calendar, Clock, CheckCircle2, Zap } from 'lucide-react'

interface Props {
  jobs: Job[]
  engineers: Engineer[]
  role: UserRole
  currentEngineerId: string
  onSelectJob: (id: string) => void
  onSelfClaim: (jobId: string) => void
}

export default function OpenPoolView({ jobs, engineers, role, currentEngineerId, onSelectJob, onSelfClaim }: Props) {
  const unassigned = jobs.filter(j => !j.assignedEngineerId && j.status === 'pending')

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 bg-white border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">Open Job Pool</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {unassigned.length} unassigned {unassigned.length === 1 ? 'job' : 'jobs'} available
          {role === 'engineer' && ' · Claim a job to get started'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {unassigned.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 bg-emerald-50 border-2 border-emerald-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 size={24} className="text-emerald-500" />
            </div>
            <p className="text-sm font-semibold text-slate-700 mb-1">All Caught Up!</p>
            <p className="text-xs text-slate-400">No unassigned jobs at the moment</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {unassigned.map(job => {
              const priorityGradient: Record<string, string> = {
                critical: 'from-red-50 border-red-200',
                high: 'from-orange-50 border-orange-200',
                medium: 'from-slate-50 border-slate-200',
                low: 'from-slate-50 border-slate-200',
              }
              return (
                <div
                  key={job.id}
                  className={cn(
                    'bg-gradient-to-b to-white border rounded-xl p-4 flex flex-col gap-3 shadow-sm',
                    priorityGradient[job.priority] || 'from-slate-50 border-slate-200'
                  )}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-400 mb-1 block">{job.id}</span>
                      <p className="text-sm font-semibold text-slate-900 truncate">{job.customerName}</p>
                    </div>
                    <PriorityBadge priority={job.priority} />
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin size={12} className="shrink-0 text-slate-400" />
                      <span className="truncate">{job.address}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Zap size={12} className="shrink-0 text-slate-400" />
                      <span>{job.serviceType}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={11} className="text-slate-400" />
                        {formatDate(job.scheduledDate)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={11} className="text-slate-400" />
                        {formatTime(job.scheduledTime)}
                      </span>
                    </div>
                  </div>

                  {/* Zone badge */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">{job.zone}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1 border-t border-slate-100">
                    <button
                      onClick={() => onSelectJob(job.id)}
                      className="flex-1 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg py-2 hover:bg-slate-50 transition-colors"
                    >
                      View Details
                    </button>
                    {role === 'engineer' ? (
                      <button
                        onClick={() => onSelfClaim(job.id)}
                        className="flex-1 text-xs font-semibold text-white bg-sky-500 hover:bg-sky-600 rounded-lg py-2 transition-colors"
                      >
                        Claim This Job
                      </button>
                    ) : (
                      <button
                        onClick={() => { onSelectJob(job.id) }}
                        className="flex-1 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg py-2 transition-colors"
                      >
                        Assign
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
