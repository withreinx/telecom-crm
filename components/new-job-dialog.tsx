'use client'
import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import type { Job, ServiceType, Priority, Engineer } from '@/lib/types'
import { generateId, generateActivityId } from '@/lib/utils'

const SERVICE_TYPES: ServiceType[] = [
  'Fiber Installation', 'ADSL Upgrade', 'ONT Replacement',
  'PBX Setup', '5G CPE', 'Tower Link', 'VDSL Upgrade'
]
const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical']
const ZONES = ['Zone A', 'Zone B', 'Zone C', 'Zone D']

const defaultChecklist = () => [
  { id: 'c1', label: 'Physical device mounted and secured', checked: false },
  { id: 'c2', label: 'Fiber/cable connected and tested', checked: false },
  { id: 'c3', label: 'Power verified', checked: false },
  { id: 'c4', label: 'Device online and pingable', checked: false },
  { id: 'c5', label: 'Serial number verified against inventory', checked: false },
  { id: 'c6', label: 'Port configuration completed', checked: false },
  { id: 'c7', label: 'Speed test passed', checked: false },
  { id: 'c8', label: 'Customer sign-off received', checked: false },
]

interface Props {
  engineers: Engineer[]
  onClose: () => void
  onSubmit: (job: Job) => void
}

export default function NewJobDialog({ engineers, onClose, onSubmit }: Props) {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    address: '',
    zone: 'Zone A',
    serviceType: 'Fiber Installation' as ServiceType,
    priority: 'medium' as Priority,
    assignedEngineerId: '',
    scheduledDate: new Date().toISOString().split('T')[0],
    scheduledTime: '09:00',
    notes: '',
  })

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    if (!form.customerName || !form.address) return
    setLoading(true)
    await new Promise(r => setTimeout(r, 400))
    const now = new Date().toISOString()
    const sla = new Date(Date.now() + 8 * 3600000).toISOString()
    const job: Job = {
      id: generateId(),
      customerName: form.customerName,
      customerPhone: form.customerPhone,
      address: form.address,
      zone: form.zone,
      serviceType: form.serviceType,
      status: form.assignedEngineerId ? 'assigned' : 'pending',
      priority: form.priority,
      assignedEngineerId: form.assignedEngineerId || null,
      scheduledDate: form.scheduledDate,
      scheduledTime: form.scheduledTime,
      slaDeadline: sla,
      notes: form.notes,
      device: {},
      checklist: defaultChecklist(),
      activityLog: [
        { id: generateActivityId(), timestamp: now, action: 'Work order created', actor: 'You', type: 'create' },
        ...(form.assignedEngineerId ? [{
          id: generateActivityId(),
          timestamp: now,
          action: `Assigned to ${engineers.find(e => e.id === form.assignedEngineerId)?.name || 'Engineer'}`,
          actor: 'You',
          type: 'assign' as const
        }] : [])
      ],
      createdAt: now,
    }
    onSubmit(job)
    setLoading(false)
    onClose()
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full sm:max-w-md bg-white sm:rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
          style={{ animation: 'fadeIn 0.18s ease-out' }}>

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">New Work Order</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg">
              <X size={17} className="text-slate-500" />
            </button>
          </div>

          {/* Form */}
          <div className="overflow-y-auto flex-1 p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Customer Name *</Label>
                <input value={form.customerName} onChange={e => set('customerName', e.target.value)}
                  placeholder="Company or person name"
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400" />
              </div>
              <div>
                <Label>Phone</Label>
                <input value={form.customerPhone} onChange={e => set('customerPhone', e.target.value)}
                  placeholder="+968 XXXX XXXX"
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400" />
              </div>
              <div>
                <Label>Zone</Label>
                <select value={form.zone} onChange={e => set('zone', e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-sky-400">
                  {ZONES.map(z => <option key={z}>{z}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <Label>Address *</Label>
                <input value={form.address} onChange={e => set('address', e.target.value)}
                  placeholder="Full site address"
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400" />
              </div>
              <div>
                <Label>Service Type</Label>
                <select value={form.serviceType} onChange={e => set('serviceType', e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-sky-400">
                  {SERVICE_TYPES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <Label>Priority</Label>
                <select value={form.priority} onChange={e => set('priority', e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-sky-400">
                  {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <Label>Date</Label>
                <input type="date" value={form.scheduledDate} onChange={e => set('scheduledDate', e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400" />
              </div>
              <div>
                <Label>Time</Label>
                <input type="time" value={form.scheduledTime} onChange={e => set('scheduledTime', e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-sky-400" />
              </div>
              <div className="col-span-2">
                <Label>Assign Engineer (optional)</Label>
                <select value={form.assignedEngineerId} onChange={e => set('assignedEngineerId', e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-sky-400">
                  <option value="">— Leave Unassigned —</option>
                  {engineers.filter(e => e.status !== 'off-duty').map(e => (
                    <option key={e.id} value={e.id}>{e.name} ({e.zone} · {e.status})</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
                  rows={2} placeholder="Special instructions..."
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-sky-400" />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-slate-100 flex gap-2">
            <button onClick={onClose}
              className="flex-1 py-2.5 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={!form.customerName || !form.address || loading}
              className="flex-1 py-2.5 text-sm font-semibold bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl transition-colors flex items-center justify-center gap-1.5">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Create Order
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-xs font-semibold text-slate-500 mb-1 block">{children}</label>
}
