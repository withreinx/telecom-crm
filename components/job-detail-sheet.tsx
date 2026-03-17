'use client'
import { useState, useEffect } from 'react'
import type { Job, Engineer, UserRole, JobStatus, DeviceInfo, ActivityEntry, SerialResponse } from '@/lib/types'
import { toast } from 'sonner'
import { StatusBadge, PriorityBadge } from './badges'
import { cn, formatDate, formatTime, formatDateTime, isOverdue, generateActivityId, getStatusLabel } from '@/lib/utils'
import {
  X, Phone, MapPin, Calendar, Clock, User, Wifi, Server,
  CheckSquare, Activity, ChevronDown, Loader2, AlertTriangle,
  Zap, Package, Save, RefreshCw, ChevronRight, Search
} from 'lucide-react'

const STATUS_OPTIONS: JobStatus[] = ['pending', 'assigned', 'in-progress', 'on-hold', 'completed', 'cancelled']

const DEVICE_TYPES = ['ONT', 'OLT', 'Router', 'Switch', 'CPE', 'PBX', 'Antenna', 'Splitter', 'Media Converter']
const CONNECTION_TYPES = ['Fiber', 'ADSL', 'VDSL', 'Ethernet', 'Coaxial', 'Wireless', 'Leased Line']

interface Props {
  job: Job | null
  engineers: Engineer[]
  role: UserRole
  currentEngineerId: string
  onClose: () => void
  onUpdateJob: (jobId: string, updates: Partial<Job>) => void
  onAssign: (jobId: string, engineerId: string, date: string, time: string) => void
  onSelfClaim: (jobId: string) => void
  onStatusChange: (jobId: string, status: JobStatus) => void
  onUpdateDevice: (jobId: string, device: Partial<DeviceInfo>) => void
  onToggleChecklist: (jobId: string, itemId: string) => void
  onFetchSerials: (psId: string, serial?: string) => Promise<SerialResponse[]>
}

type TabId = 'info' | 'assign' | 'device' | 'checklist' | 'log'

export default function JobDetailSheet({
  job, engineers, role, currentEngineerId,
  onClose, onUpdateJob, onAssign, onSelfClaim,
  onStatusChange, onUpdateDevice, onToggleChecklist, onFetchSerials
}: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('info')
  const [selectedEngineerId, setSelectedEngineerId] = useState('')
  const [schedDate, setSchedDate] = useState('')
  const [schedTime, setSchedTime] = useState('')
  const [assignLoading, setAssignLoading] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [deviceForm, setDeviceForm] = useState<Partial<DeviceInfo>>({})
  const [statusDropdown, setStatusDropdown] = useState(false)
  const [notes, setNotes] = useState('')
  const [serialSearch, setSerialSearch] = useState('')
  const [serialResults, setSerialResults] = useState<SerialResponse[]>([])
  const [serialLoading, setSerialLoading] = useState(false)
  const [showSerialDropdown, setShowSerialDropdown] = useState(false)

  useEffect(() => {
    if (job) {
      setDeviceForm(job.device || {})
      setSelectedEngineerId(job.assignedEngineerId || '')
      setSchedDate(job.scheduledDate || '')
      setSchedTime(job.scheduledTime || '')
      setNotes(job.notes || '')
      setActiveTab('info')
    }
  }, [job?.id])

  if (!job) return null

  const assignedEngineer = engineers.find(e => e.id === job.assignedEngineerId)
  const overdue = isOverdue(job.slaDeadline) && job.status !== 'completed' && job.status !== 'cancelled'
  const checklistDone = job.checklist.filter(c => c.checked).length
  const checklistTotal = job.checklist.length
  const isEngineer = role === 'engineer'
  const isOwnJob = job.assignedEngineerId === currentEngineerId
  const canSelfClaim = isEngineer && !job.assignedEngineerId && job.status === 'pending'
  const deviceReadOnly = isEngineer && !isOwnJob

  const handleAssign = async () => {
    if (!selectedEngineerId) return
    setAssignLoading(true)
    await new Promise(r => setTimeout(r, 500))
    onAssign(job.id, selectedEngineerId, schedDate, schedTime)
    setAssignLoading(false)
    setSaveMsg('Assigned successfully')
    setTimeout(() => setSaveMsg(''), 2500)
  }

  const handleSelfClaim = async () => {
    setAssignLoading(true)
    await new Promise(r => setTimeout(r, 400))
    onSelfClaim(job.id)
    setAssignLoading(false)
    setSaveMsg('Job claimed!')
    setTimeout(() => setSaveMsg(''), 2500)
  }

  const handleSaveDevice = () => {
    onUpdateDevice(job.id, deviceForm)
    setSaveMsg('Device info saved')
    setTimeout(() => setSaveMsg(''), 2500)
  }

  const handleSaveNotes = () => {
    onUpdateJob(job.id, { notes })
    setSaveMsg('Notes saved')
    setTimeout(() => setSaveMsg(''), 2500)
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'info', label: 'Info', icon: <User size={14} /> },
    // { id: 'assign', label: 'Assign', icon: <User size={14} /> },
    { id: 'device', label: 'Device', icon: <Server size={14} /> },
    { id: 'checklist', label: `Check (${checklistDone}/${checklistTotal})`, icon: <CheckSquare size={14} /> },
    { id: 'log', label: 'Log', icon: <Activity size={14} /> },
  ]

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col"
        style={{ animation: 'slideRight 0.22s ease-out' }}>

        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-100 bg-slate-50">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">
                  {job.id}
                </span>
                {overdue && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                    <AlertTriangle size={10} /> Overdue
                  </span>
                )}
              </div>
              <h2 className="text-base font-semibold text-slate-900 mt-1 truncate">{job.customerName}</h2>
              <p className="text-xs text-slate-500 truncate">{job.serviceType}</p>
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors shrink-0">
              <X size={18} className="text-slate-500" />
            </button>
          </div>

          {/* Status + Priority row */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <button
                onClick={() => setStatusDropdown(!statusDropdown)}
                className="flex items-center gap-1"
                disabled={isEngineer && !isOwnJob}
              >
                <StatusBadge status={job.status} />
                {(!isEngineer || isOwnJob) && <ChevronDown size={12} className="text-slate-400 -ml-1" />}
              </button>
              {statusDropdown && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-10 py-1 min-w-36">
                  {STATUS_OPTIONS.map(s => (
                    <button
                      key={s}
                      onClick={() => { onStatusChange(job.id, s); setStatusDropdown(false) }}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 transition-colors font-medium text-slate-700"
                    >
                      {getStatusLabel(s)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <PriorityBadge priority={job.priority} />
            {assignedEngineer && (
              <span className="flex items-center gap-1 text-xs text-slate-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                <span className="w-4 h-4 rounded-full text-white flex items-center justify-center text-[9px] font-bold shrink-0"
                  style={{ background: assignedEngineer.color }}>
                  {assignedEngineer.initials}
                </span>
                {assignedEngineer.name.split(' ')[0]}
              </span>
            )}
          </div>
        </div>

        {/* View-only banner for engineers viewing another engineer's job */}
        {isEngineer && !isOwnJob && !!job.assignedEngineerId && (
          <div className="mx-4 mt-2 px-3 py-2 bg-slate-100 border border-slate-200 text-slate-500 text-xs font-medium rounded-lg flex items-center gap-2">
            <span>👁</span>
            View only — this job belongs to another engineer
          </div>
        )}

        {/* Save feedback */}
        {saveMsg && (
          <div className="mx-4 mt-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium rounded-lg">
            ✓ {saveMsg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-slate-100 bg-white px-1 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-all whitespace-nowrap',
                activeTab === tab.id
                  ? 'border-sky-500 text-sky-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">

          {/* INFO TAB */}
          {activeTab === 'info' && (
            <div className="p-4 space-y-4 fade-in">
              <InfoRow icon={<MapPin size={14} />} label="Address" value={job.address} />
              <InfoRow icon={<Phone size={14} />} label="Customer Phone" value={job.customerPhone} />
              <InfoRow icon={<MapPin size={14} />} label="Zone" value={job.zone} />
              <InfoRow icon={<Zap size={14} />} label="Service Type" value={job.serviceType} />
              <InfoRow icon={<Calendar size={14} />} label="Scheduled" value={`${formatDate(job.scheduledDate)} at ${formatTime(job.scheduledTime)}`} />
              <InfoRow
                icon={<Clock size={14} />}
                label="SLA Deadline"
                value={formatDateTime(job.slaDeadline)}
                valueClass={overdue ? 'text-red-600 font-semibold' : ''}
              />

              <div className="border-t border-slate-100 pt-4">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Notes</label>
                <textarea
                  value={notes}
                  onChange={e => isEngineer && !isOwnJob ? undefined : setNotes(e.target.value)}
                  readOnly={isEngineer && !isOwnJob}
                  rows={3}
                  placeholder="Add notes..."
                  className={cn(
                    "w-full text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 resize-none focus:outline-none focus:ring-1 focus:ring-sky-400",
                    isEngineer && !isOwnJob && "cursor-default text-slate-400"
                  )}
                />
                {notes !== job.notes && !(isEngineer && !isOwnJob) && (
                  <button
                    onClick={handleSaveNotes}
                    className="mt-2 text-xs bg-sky-500 hover:bg-sky-600 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                  >
                    Save Notes
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ASSIGN TAB */}
          {activeTab === 'assign' && (
            <div className="p-4 fade-in">
              {canSelfClaim ? (
                <div className="space-y-4">
                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-center">
                    <User size={28} className="mx-auto text-sky-400 mb-2" />
                    <p className="text-sm font-semibold text-sky-800 mb-1">Unassigned Job</p>
                    <p className="text-xs text-sky-600 mb-4">You can claim this job for yourself</p>
                    <button
                      onClick={handleSelfClaim}
                      disabled={assignLoading}
                      className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
                    >
                      {assignLoading ? <Loader2 size={15} className="animate-spin" /> : null}
                      Claim This Job
                    </button>
                  </div>
                </div>
              ) : isEngineer ? (
                <div className="text-center py-8">
                  {assignedEngineer ? (
                    <>
                      <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg mx-auto mb-3"
                        style={{ background: assignedEngineer.color }}>
                        {assignedEngineer.initials}
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{assignedEngineer.name}</p>
                      <p className="text-xs text-slate-500 mt-1">{assignedEngineer.zone} · {assignedEngineer.specialization}</p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">No engineer assigned yet</p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Current assignment */}
                  {assignedEngineer && (
                    <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3 mb-4">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ background: assignedEngineer.color }}>
                        {assignedEngineer.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-700">{assignedEngineer.name}</p>
                        <p className="text-xs text-slate-500">{assignedEngineer.zone} · {assignedEngineer.specialization}</p>
                      </div>
                      <span className="text-xs text-blue-600 font-medium bg-blue-100 px-2 py-0.5 rounded-full">Assigned</span>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 block">
                      {assignedEngineer ? 'Reassign Engineer' : 'Assign Engineer'}
                    </label>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {engineers.map(eng => (
                        <button
                          key={eng.id}
                          onClick={() => setSelectedEngineerId(eng.id)}
                          className={cn(
                            'w-full flex items-center gap-3 p-2.5 rounded-xl border transition-all text-left',
                            selectedEngineerId === eng.id
                              ? 'border-sky-400 bg-sky-50'
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50',
                            eng.status === 'off-duty' && 'opacity-50 cursor-not-allowed'
                          )}
                          disabled={eng.status === 'off-duty'}
                        >
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ background: eng.color }}>
                            {eng.initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{eng.name}</p>
                            <p className="text-xs text-slate-400">{eng.zone} · {eng.activeJobs} active jobs</p>
                          </div>
                          <span className={cn(
                            'text-xs px-2 py-0.5 rounded-full font-medium shrink-0',
                            eng.status === 'available' ? 'bg-emerald-50 text-emerald-700' :
                            eng.status === 'busy' ? 'bg-amber-50 text-amber-700' :
                            'bg-slate-100 text-slate-500'
                          )}>
                            {eng.status === 'available' ? 'Free' : eng.status === 'busy' ? 'Busy' : 'Off'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Date</label>
                      <input
                        type="date"
                        value={schedDate}
                        onChange={e => setSchedDate(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Time</label>
                      <input
                        type="time"
                        value={schedTime}
                        onChange={e => setSchedTime(e.target.value)}
                        className="w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleAssign}
                    disabled={!selectedEngineerId || assignLoading}
                    className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    {assignLoading ? <Loader2 size={15} className="animate-spin" /> : null}
                    {assignedEngineer ? 'Reassign' : 'Confirm Assignment'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* DEVICE TAB */}
          {activeTab === 'device' && (
            <div className="p-4 space-y-5 fade-in">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <Package size={12} /> Device Information
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <FormLabel>Device Type</FormLabel>
                    <select
                      value={deviceForm.deviceType || ''}
                      onChange={e => !deviceReadOnly && setDeviceForm(p => ({ ...p, deviceType: e.target.value }))}
                      disabled={deviceReadOnly}
                      className={cn("w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-sky-400", deviceReadOnly && "bg-slate-50 text-slate-400 cursor-default")}
                    >
                      <option value="">Select type...</option>
                      {DEVICE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <FormField label="Brand" value={deviceForm.brand || ''} onChange={v => setDeviceForm(p => ({ ...p, brand: v }))} readOnly={deviceReadOnly} />
                  <FormField label="Model" value={deviceForm.model || ''} onChange={v => setDeviceForm(p => ({ ...p, model: v }))} readOnly={deviceReadOnly} />
                  <div className="col-span-2">
                    <FormLabel>Serial Number</FormLabel>
                    <div className="relative">
                      <input
                        value={serialSearch || deviceForm.serialNumber || ''}
                        onChange={e => {
                          if (deviceReadOnly) return
                          const val = e.target.value
                          setSerialSearch(val)
                          setDeviceForm(p => ({ ...p, serialNumber: val }))
                        }}
                        readOnly={deviceReadOnly}
                        placeholder="Search serial or type manually..."
                        className={cn("w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 pr-9 font-mono focus:outline-none focus:ring-1 focus:ring-sky-400", deviceReadOnly && "bg-slate-50 text-slate-400 cursor-default")}
                      />
                      {!deviceReadOnly && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!deviceForm.deviceType) {
                              toast.error('Select device type first')
                              return
                            }
                            setSerialLoading(true)
                            setShowSerialDropdown(true)
                            try {
                              const results = await onFetchSerials(
                                deviceForm.deviceType,
                                serialSearch || undefined
                              )
                              setSerialResults(results)
                            } catch {
                              setSerialResults([])
                              toast.error('Failed to fetch serials')
                            } finally {
                              setSerialLoading(false)
                            }
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-500 transition-colors"
                          title="Search serials from inventory"
                        >
                          {serialLoading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                        </button>
                      )}
                      {showSerialDropdown && serialResults.length > 0 && (
                        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                          {serialResults.map((s, i) => (
                            <button
                              key={`${s.resourceId}-${i}`}
                              type="button"
                              onClick={() => {
                                setDeviceForm(p => ({ ...p, serialNumber: s.value }))
                                setSerialSearch(s.value)
                                setShowSerialDropdown(false)
                              }}
                              className="w-full text-left px-3 py-2 text-sm font-mono hover:bg-sky-50 border-b border-slate-50 last:border-0 flex justify-between items-center"
                            >
                              <span>{s.value}</span>
                              <span className="text-xs text-slate-400">{s.psId}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {showSerialDropdown && !serialLoading && serialResults.length === 0 && (
                        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-center text-sm text-slate-400">
                          No serials found
                        </div>
                      )}
                    </div>
                    {showSerialDropdown && (
                      <div className="fixed inset-0 z-40" onClick={() => setShowSerialDropdown(false)} />
                    )}
                  </div>
                  <FormField label="MAC Address" value={deviceForm.macAddress || ''} onChange={v => setDeviceForm(p => ({ ...p, macAddress: v }))} placeholder="XX:XX:XX:XX:XX:XX" mono readOnly={deviceReadOnly} />
                  <FormField label="Firmware" value={deviceForm.firmwareVersion || ''} onChange={v => setDeviceForm(p => ({ ...p, firmwareVersion: v }))} readOnly={deviceReadOnly} />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <Wifi size={12} /> Connection Setup
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <FormLabel>Connection Type</FormLabel>
                    <select
                      value={deviceForm.connectionType || ''}
                      onChange={e => !deviceReadOnly && setDeviceForm(p => ({ ...p, connectionType: e.target.value }))}
                      disabled={deviceReadOnly}
                      className={cn("w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-sky-400", deviceReadOnly && "bg-slate-50 text-slate-400 cursor-default")}
                    >
                      <option value="">Select...</option>
                      {CONNECTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <FormField label="Port Number" value={deviceForm.portNumber || ''} onChange={v => setDeviceForm(p => ({ ...p, portNumber: v }))} placeholder="GE-0/1/4" mono readOnly={deviceReadOnly} />
                  <FormField label="VLAN ID" value={deviceForm.vlanId || ''} onChange={v => setDeviceForm(p => ({ ...p, vlanId: v }))} placeholder="100" readOnly={deviceReadOnly} />
                  <div className="col-span-2">
                    <FormLabel>IP Address</FormLabel>
                    <div className="flex items-center gap-2">
                      <input
                        value={deviceForm.ipAddress || ''}
                        onChange={e => !deviceReadOnly && setDeviceForm(p => ({ ...p, ipAddress: e.target.value }))}
                        readOnly={deviceReadOnly || deviceForm.isDhcp}
                        disabled={deviceForm.isDhcp}
                        placeholder="192.168.1.x"
                        className={cn("flex-1 text-sm border border-slate-200 rounded-lg px-2.5 py-2 font-mono focus:outline-none focus:ring-1 focus:ring-sky-400 disabled:bg-slate-50 disabled:text-slate-400", deviceReadOnly && "bg-slate-50 text-slate-400 cursor-default")}
                      />
                      <label className="flex items-center gap-1.5 cursor-pointer shrink-0">
                        <div
                          onClick={() => !deviceReadOnly && setDeviceForm(p => ({ ...p, isDhcp: !p.isDhcp }))}
                          className={cn(
                            'w-8 h-4.5 rounded-full relative transition-colors',
                            deviceReadOnly ? 'cursor-default' : 'cursor-pointer',
                            deviceForm.isDhcp ? 'bg-sky-500' : 'bg-slate-300'
                          )}
                        >
                          <span className={cn(
                            'absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-transform',
                            deviceForm.isDhcp ? 'translate-x-3.5' : 'translate-x-0.5'
                          )} />
                        </div>
                        <span className="text-xs text-slate-600 font-medium">DHCP</span>
                      </label>
                    </div>
                  </div>
                  <FormField label="Uplink Port" value={deviceForm.uplinkPort || ''} onChange={v => setDeviceForm(p => ({ ...p, uplinkPort: v }))} readOnly={deviceReadOnly} />
                  <FormField label="Downlink Port" value={deviceForm.downlinkPort || ''} onChange={v => setDeviceForm(p => ({ ...p, downlinkPort: v }))} readOnly={deviceReadOnly} />
                  <FormField label="OLT / DSLAM" value={deviceForm.oltName || ''} onChange={v => setDeviceForm(p => ({ ...p, oltName: v }))} readOnly={deviceReadOnly} />
                  <FormField label="Cable ID" value={deviceForm.cableId || ''} onChange={v => setDeviceForm(p => ({ ...p, cableId: v }))} mono readOnly={deviceReadOnly} />
                </div>
              </div>

              {!deviceReadOnly && (
              <button
                onClick={handleSaveDevice}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                <Save size={14} /> Save Device Info
              </button>
              )}
            </div>
          )}

          {/* CHECKLIST TAB */}
          {activeTab === 'checklist' && (
            <div className="p-4 fade-in">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Installation Checklist</span>
                <span className="text-xs font-bold text-slate-700">{checklistDone}/{checklistTotal}</span>
              </div>
              {/* Progress bar */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full mb-5 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${(checklistDone / checklistTotal) * 100}%` }}
                />
              </div>

              <div className="space-y-2">
                {job.checklist.map(item => (
                  <button
                    key={item.id}
                    onClick={() => !deviceReadOnly && onToggleChecklist(job.id, item.id)}
                    disabled={deviceReadOnly}
                    className={cn(
                      'w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all',
                      deviceReadOnly ? 'cursor-default' : '',
                      item.checked
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <div className={cn(
                      'w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all',
                      item.checked ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300'
                    )}>
                      {item.checked && (
                        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                          <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <span className={cn(
                      'text-sm transition-colors',
                      item.checked ? 'text-emerald-800 line-through opacity-60' : 'text-slate-700'
                    )}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Speed test fields */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Speed Test Results</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FormLabel>Download (Mbps)</FormLabel>
                    <input
                      value={deviceForm.downloadSpeed || ''}
                      onChange={e => !deviceReadOnly && setDeviceForm(p => ({ ...p, downloadSpeed: e.target.value }))}
                      readOnly={deviceReadOnly}
                      type="number"
                      placeholder="e.g. 100"
                      className={cn("w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400", deviceReadOnly && "bg-slate-50 text-slate-400 cursor-default")}
                    />
                  </div>
                  <div>
                    <FormLabel>Upload (Mbps)</FormLabel>
                    <input
                      value={deviceForm.uploadSpeed || ''}
                      onChange={e => !deviceReadOnly && setDeviceForm(p => ({ ...p, uploadSpeed: e.target.value }))}
                      readOnly={deviceReadOnly}
                      type="number"
                      placeholder="e.g. 50"
                      className={cn("w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400", deviceReadOnly && "bg-slate-50 text-slate-400 cursor-default")}
                    />
                  </div>
                </div>
                {!deviceReadOnly && (deviceForm.downloadSpeed || deviceForm.uploadSpeed) && (
                  <button
                    onClick={handleSaveDevice}
                    className="mt-3 text-xs bg-sky-500 hover:bg-sky-600 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                  >
                    Save Speed Test
                  </button>
                )}
              </div>
            </div>
          )}

          {/* LOG TAB */}
          {activeTab === 'log' && (
            <div className="p-4 fade-in">
              <div className="relative pl-4">
                <div className="absolute left-2 top-0 bottom-0 w-px bg-slate-200" />
                <div className="space-y-4">
                  {[...job.activityLog].reverse().map((entry, idx) => (
                    <div key={entry.id} className="relative">
                      <div className={cn(
                        'absolute -left-2.5 top-1 w-2 h-2 rounded-full border-2 border-white',
                        entry.type === 'create' ? 'bg-slate-400' :
                        entry.type === 'assign' ? 'bg-blue-500' :
                        entry.type === 'claim' ? 'bg-violet-500' :
                        entry.type === 'status' ? 'bg-amber-500' :
                        entry.type === 'device' ? 'bg-sky-500' :
                        'bg-slate-400'
                      )} />
                      <p className="text-sm text-slate-700 font-medium leading-snug">{entry.action}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-xs text-slate-400">{formatDateTime(entry.timestamp)}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-500 font-medium">{entry.actor}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  )
}

function InfoRow({ icon, label, value, valueClass }: {
  icon: React.ReactNode; label: string; value: string; valueClass?: string
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-slate-400 mt-0.5 shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-400 font-medium mb-0.5">{label}</p>
        <p className={cn('text-sm text-slate-800 font-medium', valueClass)}>{value}</p>
      </div>
    </div>
  )
}

function FormLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-xs font-semibold text-slate-500 mb-1 block">{children}</label>
}

function FormField({ label, value, onChange, placeholder, mono, readOnly }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; readOnly?: boolean
}) {
  return (
    <div>
      <FormLabel>{label}</FormLabel>
      <input
        value={value}
        onChange={readOnly ? () => {} : e => onChange(e.target.value)}
        readOnly={readOnly}
        placeholder={placeholder}
        className={cn(
          'w-full text-sm border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400',
          mono && 'font-mono',
          readOnly && 'bg-slate-50 text-slate-400 cursor-default'
        )}
      />
    </div>
  )
}
