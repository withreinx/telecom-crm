import { useEffect, useRef, useCallback } from 'react'
import type { Job, JobStatus } from '@/lib/types'

interface JobEvent {
  type: 'JOB_ASSIGNED' | 'JOB_SELF_CLAIMED' | 'JOB_STATUS_CHANGED' | 'JOB_CANCELLED'
  jobId: string
  customerName?: string
  status?: JobStatus
}

interface UseWebSocketOptions {
  engineerId: string | null
  role: 'supervisor' | 'engineer'
  onJobAssigned?: (customerName: string) => void
  onRefetch?: () => void
  onJobUpdated?: (jobId: string, updates: Partial<Job>) => void
}

const WS_BASE = 'ws://localhost:8080'

export function useWebSocket({
  engineerId,
  role,
  onJobAssigned,
  onRefetch,
  onJobUpdated,
}: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  // Keep stable callback refs so connect() doesn't re-run on every render
  const onJobAssignedRef = useRef(onJobAssigned)
  const onRefetchRef = useRef(onRefetch)
  const onJobUpdatedRef = useRef(onJobUpdated)
  useEffect(() => { onJobAssignedRef.current = onJobAssigned }, [onJobAssigned])
  useEffect(() => { onRefetchRef.current = onRefetch }, [onRefetch])
  useEffect(() => { onJobUpdatedRef.current = onJobUpdated }, [onJobUpdated])

  const connect = useCallback(() => {
    if (!mountedRef.current || role !== 'engineer' || !engineerId) return

    const ws = new WebSocket(`${WS_BASE}/ws/engineer/${engineerId}`)
    wsRef.current = ws

    ws.onmessage = (event) => {
      let data: JobEvent
      try {
        data = JSON.parse(event.data as string) as JobEvent
      } catch {
        return
      }

      switch (data.type) {
        case 'JOB_ASSIGNED':
          onJobAssignedRef.current?.(data.customerName ?? 'Unknown Customer')
          break
        case 'JOB_SELF_CLAIMED':
          onRefetchRef.current?.()
          break
        case 'JOB_STATUS_CHANGED':
          if (data.status) {
            onJobUpdatedRef.current?.(data.jobId, { status: data.status })
          }
          break
        case 'JOB_CANCELLED':
          onJobUpdatedRef.current?.(data.jobId, { status: 'cancelled' })
          break
      }
    }

    ws.onclose = () => {
      if (!mountedRef.current) return
      reconnectRef.current = setTimeout(connect, 3_000)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [engineerId, role])

  useEffect(() => {
    mountedRef.current = true
    connect()
    return () => {
      mountedRef.current = false
      if (reconnectRef.current) clearTimeout(reconnectRef.current)
      wsRef.current?.close()
    }
  }, [connect])
}
