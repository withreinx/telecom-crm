import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { JobStatus, Priority, EngineerStatus } from './types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatTime(timeStr: string): string {
  const [h, m] = timeStr.split(':')
  const hour = parseInt(h)
  return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`
}

export function formatDateTime(isoStr: string): string {
  const d = new Date(isoStr)
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function isOverdue(slaDeadline: string): boolean {
  return new Date(slaDeadline) < new Date()
}

export function getStatusColor(status: JobStatus): string {
  switch (status) {
    case 'pending': return 'bg-slate-100 text-slate-700 border-slate-200'
    case 'assigned': return 'bg-blue-50 text-blue-700 border-blue-200'
    case 'in-progress': return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'on-hold': return 'bg-orange-50 text-orange-700 border-orange-200'
    case 'completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'cancelled': return 'bg-red-50 text-red-600 border-red-200'
    default: return 'bg-slate-100 text-slate-600'
  }
}

export function getStatusDot(status: JobStatus): string {
  switch (status) {
    case 'pending': return 'bg-slate-400'
    case 'assigned': return 'bg-blue-500'
    case 'in-progress': return 'bg-amber-500'
    case 'on-hold': return 'bg-orange-500'
    case 'completed': return 'bg-emerald-500'
    case 'cancelled': return 'bg-red-500'
    default: return 'bg-slate-400'
  }
}

export function getPriorityColor(priority: Priority): string {
  switch (priority) {
    case 'low': return 'bg-slate-100 text-slate-600 border-slate-200'
    case 'medium': return 'bg-sky-50 text-sky-700 border-sky-200'
    case 'high': return 'bg-orange-50 text-orange-700 border-orange-200'
    case 'critical': return 'bg-red-50 text-red-700 border-red-200'
    default: return 'bg-slate-100 text-slate-600'
  }
}

export function getEngineerStatusColor(status: EngineerStatus): string {
  switch (status) {
    case 'available': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'busy': return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'off-duty': return 'bg-slate-100 text-slate-500 border-slate-200'
    default: return 'bg-slate-100 text-slate-600'
  }
}

export function getStatusLabel(status: JobStatus): string {
  switch (status) {
    case 'pending': return 'Pending'
    case 'assigned': return 'Assigned'
    case 'in-progress': return 'In Progress'
    case 'on-hold': return 'On Hold'
    case 'completed': return 'Completed'
    case 'cancelled': return 'Cancelled'
    default: return status
  }
}

export function generateId(): string {
  return `WO-2025-${Math.floor(Math.random() * 9000 + 1000)}`
}

export function generateActivityId(): string {
  return `act-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
}
