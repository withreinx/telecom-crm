export type JobStatus = 'pending' | 'assigned' | 'in-progress' | 'on-hold' | 'completed' | 'cancelled'
export type Priority = 'low' | 'medium' | 'high' | 'critical'
export type ServiceType = 'Fiber Installation' | 'ADSL Upgrade' | 'ONT Replacement' | 'PBX Setup' | '5G CPE' | 'Tower Link' | 'VDSL Upgrade'
export type EngineerStatus = 'available' | 'busy' | 'off-duty'
export type UserRole = 'supervisor' | 'engineer'

export interface Engineer {
  id: string
  name: string
  initials: string
  specialization: string
  zone: string
  phone: string
  status: EngineerStatus
  activeJobs: number
  completionRate: number
  color: string
}

export interface ChecklistItem {
  id: string
  label: string
  checked: boolean
}

export interface ActivityEntry {
  id: string
  timestamp: string
  action: string
  actor: string
  type: 'assign' | 'status' | 'device' | 'note' | 'claim' | 'create'
}

export interface DeviceInfo {
  deviceType: string
  brand: string
  model: string
  serialNumber: string
  macAddress: string
  firmwareVersion: string
  connectionType: string
  portNumber: string
  vlanId: string
  ipAddress: string
  isDhcp: boolean
  uplinkPort: string
  downlinkPort: string
  slotNumber: string
  oltName: string
  cableId: string
  downloadSpeed: string
  uploadSpeed: string
}

export interface SerialResponse {
  resourceId: string
  psId: string
  value: string
}

export interface SerialInfo {
  psId: string
  resourceId: string
  serial: string
}

export interface Job {
  id: string
  customerName: string
  customerPhone: string
  address: string
  zone: string
  serviceType: ServiceType
  status: JobStatus
  priority: Priority
  assignedEngineerId: string | null
  scheduledDate: string
  scheduledTime: string
  slaDeadline: string
  notes: string
  device: Partial<DeviceInfo>
  checklist: ChecklistItem[]
  activityLog: ActivityEntry[]
  serials: SerialInfo[]
  createdAt: string
}
