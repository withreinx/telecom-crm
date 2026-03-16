'use client'
import { useState, useMemo } from 'react'
import type { Job, Engineer, JobStatus, UserRole } from '@/lib/types'
import { StatusBadge, PriorityBadge } from '../badges'
import { cn, formatDate, formatTime, isOverdue } from '@/lib/utils'
import { Search, Filter, Plus, AlertTriangle, ChevronDown, Phone, MapPin } from 'lucide-react'

const STATUS_FILTERS: { value: JobStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'on-hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
]

interface Props {
  jobs: Job[]
  engineers: Engineer[]
  role: UserRole
  currentEngineerId: string
  onSelectJob: (id: string) => void
  onNewJob: () => void
}

export default function JobsView({ jobs, engineers, role, currentEngineerId, onSelectJob, onNewJob }: Props) {
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const filtered = useMemo(() => {
    return jobs.filter(j => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false
      if (priorityFilter && j.priority !== priorityFilter) return false
      if (search) {
        const q = search.toLowerCase()
        if (!j.id.toLowerCase().includes(q) && !j.customerName.toLowerCase().includes(q) && !j.address.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [jobs, statusFilter, search, priorityFilter])

  const getEngineerName = (id: string | null) => {
    if (!id) return null
    return engineers.find(e => e.id === id)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="px-4 pt-4 pb-3 bg-white border-b border-slate-100 space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by ID, customer, address..."
              className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-400 focus:bg-white"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium border rounded-lg transition-colors shrink-0',
              showFilters || priorityFilter
                ? 'bg-sky-50 border-sky-300 text-sky-700'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            )}
          >
            <Filter size={14} />
            <span className="hidden sm:inline">Filter</span>
          </button>
          {role === 'supervisor' && (
            <button
              onClick={onNewJob}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded-lg transition-colors shrink-0"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">New</span>
            </button>
          )}
        </div>

        {/* Filter row */}
        {showFilters && (
          <div className="flex items-center gap-2 fade-in">
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-400"
            >
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            {priorityFilter && (
              <button onClick={() => setPriorityFilter('')}
                className="text-xs text-slate-500 hover:text-slate-700 underline">
                Clear
              </button>
            )}
          </div>
        )}

        {/* Status tabs */}
        <div className="flex gap-1 overflow-x-auto no-scrollbar -mx-1 px-1">
          {STATUS_FILTERS.map(sf => {
            const count = sf.value === 'all' ? jobs.length : jobs.filter(j => j.status === sf.value).length
            return (
              <button
                key={sf.value}
                onClick={() => setStatusFilter(sf.value)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all shrink-0',
                  statusFilter === sf.value
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {sf.label}
                <span className={cn(
                  'text-xs px-1.5 py-0 rounded-full font-semibold',
                  statusFilter === sf.value ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'
                )}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Results count */}
      <div className="px-4 py-2 bg-white border-b border-slate-100">
        <p className="text-xs text-slate-400">
          {filtered.length} of {jobs.filter(j => j.status !== 'cancelled').length} work orders
          {search && ` · "${search}"`}
        </p>
      </div>

      {/* Job list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
              <Search size={20} className="text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-600 mb-1">No work orders found</p>
            <p className="text-xs text-slate-400">Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['WO ID', 'Customer', 'Service', 'Status', 'Priority', 'Engineer', 'Scheduled', 'SLA'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 px-4 py-2.5 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(job => {
                    const eng = getEngineerName(job.assignedEngineerId)
                    const overdue = isOverdue(job.slaDeadline) && !['completed', 'cancelled'].includes(job.status)
                    return (
                      <tr
                        key={job.id}
                        onClick={() => onSelectJob(job.id)}
                        className="hover:bg-sky-50/50 cursor-pointer transition-colors group"
                      >
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded group-hover:bg-sky-100 transition-colors">
                            {job.id}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-slate-800 truncate max-w-36">{job.customerName}</p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 truncate max-w-36">
                            <MapPin size={10} />{job.address.split(',')[0]}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{job.serviceType}</td>
                        <td className="px-4 py-3"><StatusBadge status={job.status} /></td>
                        <td className="px-4 py-3"><PriorityBadge priority={job.priority} /></td>
                        <td className="px-4 py-3">
                          {eng ? (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0"
                                style={{ background: eng.color }}>{eng.initials}</div>
                              <span className="text-xs text-slate-600 truncate max-w-24">{eng.name.split(' ')[0]}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-red-500 font-medium flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" />
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatDate(job.scheduledDate)}<br />
                          <span className="text-slate-400">{formatTime(job.scheduledTime)}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn('text-xs font-medium', overdue ? 'text-red-600' : 'text-slate-500')}>
                            {overdue && <AlertTriangle size={11} className="inline mr-1" />}
                            {new Date(job.slaDeadline).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filtered.map(job => {
                const eng = getEngineerName(job.assignedEngineerId)
                const overdue = isOverdue(job.slaDeadline) && !['completed', 'cancelled'].includes(job.status)
                return (
                  <button
                    key={job.id}
                    onClick={() => onSelectJob(job.id)}
                    className="w-full text-left px-4 py-3.5 hover:bg-slate-50 active:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-mono text-xs font-semibold text-slate-500">{job.id}</span>
                          {overdue && <AlertTriangle size={11} className="text-red-500" />}
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate">{job.customerName}</p>
                        <p className="text-xs text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <MapPin size={10} className="shrink-0" />
                          {job.address.split(',').slice(0, 2).join(',')}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <StatusBadge status={job.status} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{job.serviceType}</span>
                        <PriorityBadge priority={job.priority} />
                      </div>
                      {eng ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full text-white flex items-center justify-center text-[9px] font-bold"
                            style={{ background: eng.color }}>{eng.initials}</div>
                          <span className="text-xs text-slate-500">{eng.name.split(' ')[0]}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-red-500 font-medium">Unassigned</span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                      <span>{formatDate(job.scheduledDate)} {formatTime(job.scheduledTime)}</span>
                      {overdue && <span className="text-red-500 font-medium ml-auto">SLA Overdue</span>}
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
