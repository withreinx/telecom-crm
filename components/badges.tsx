'use client'
import { cn, getStatusColor, getPriorityColor, getStatusDot, getEngineerStatusColor, getStatusLabel } from '@/lib/utils'
import type { JobStatus, Priority, EngineerStatus } from '@/lib/types'

export function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border',
      getStatusColor(status)
    )}>
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', getStatusDot(status))} />
      {getStatusLabel(status)}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const labels: Record<Priority, string> = {
    low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical'
  }
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border tracking-wide uppercase',
      getPriorityColor(priority)
    )}>
      {priority === 'critical' && <span className="pulse-red mr-1 w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />}
      {labels[priority]}
    </span>
  )
}

export function EngineerStatusBadge({ status }: { status: EngineerStatus }) {
  const labels: Record<EngineerStatus, string> = {
    available: 'Available', busy: 'Busy', 'off-duty': 'Off Duty'
  }
  const dot: Record<EngineerStatus, string> = {
    available: 'bg-emerald-500', busy: 'bg-amber-500', 'off-duty': 'bg-slate-400'
  }
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border',
      getEngineerStatusColor(status)
    )}>
      <span className={cn('w-1.5 h-1.5 rounded-full', dot[status])} />
      {labels[status]}
    </span>
  )
}
