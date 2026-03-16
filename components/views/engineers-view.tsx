'use client'
import { useState } from 'react'
import type { Engineer, Job } from '@/lib/types'
import { EngineerStatusBadge } from '../badges'
import { cn } from '@/lib/utils'
import { Phone, MapPin, Briefcase, TrendingUp } from 'lucide-react'

interface Props {
  engineers: Engineer[]
  jobs: Job[]
}

export default function EngineersView({ engineers, jobs }: Props) {
  const [search, setSearch] = useState('')

  const filtered = engineers.filter(e =>
    !search || e.name.toLowerCase().includes(search.toLowerCase()) || e.zone.toLowerCase().includes(search.toLowerCase())
  )

  const getEngineerJobs = (id: string) => jobs.filter(j => j.assignedEngineerId === id && j.status !== 'cancelled')

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 bg-white border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900 mb-2">Field Engineers</h2>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search engineers..."
          className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:bg-white"
        />
        <div className="flex gap-3 mt-2 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />{engineers.filter(e => e.status === 'available').length} Available</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />{engineers.filter(e => e.status === 'busy').length} Busy</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />{engineers.filter(e => e.status === 'off-duty').length} Off</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map(eng => {
            const engJobs = getEngineerJobs(eng.id)
            const activeJob = engJobs.find(j => j.status === 'in-progress')
            return (
              <div
                key={eng.id}
                className="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-3 mb-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ background: eng.color }}
                  >
                    {eng.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{eng.name}</p>
                    <p className="text-xs text-slate-400">{eng.specialization}</p>
                  </div>
                  <EngineerStatusBadge status={eng.status} />
                </div>

                <div className="space-y-1.5 mb-3">
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin size={11} className="text-slate-400" />{eng.zone}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Phone size={11} className="text-slate-400" />{eng.phone}
                  </p>
                </div>

                <div className="flex items-center gap-4 pt-2 border-t border-slate-100">
                  <div className="text-center">
                    <p className="text-base font-bold text-slate-900">{eng.activeJobs}</p>
                    <p className="text-xs text-slate-400">Active</p>
                  </div>
                  <div className="text-center">
                    <p className="text-base font-bold text-slate-900">{eng.completionRate}%</p>
                    <p className="text-xs text-slate-400">Completion</p>
                  </div>
                  <div className="flex-1">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full"
                        style={{ width: `${eng.completionRate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {activeJob && (
                  <div className="mt-3 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                    <p className="text-xs font-semibold text-amber-700 mb-0.5">Currently On</p>
                    <p className="text-xs text-amber-800 truncate">{activeJob.customerName}</p>
                    <p className="text-xs text-amber-600 truncate">{activeJob.serviceType}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
