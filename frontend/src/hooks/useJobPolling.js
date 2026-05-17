import { useState, useEffect, useRef } from 'react'
import { getJobStatus } from '../utils/api'

export function useJobPolling(jobId, { onReady, onDone, onError } = {}) {
  const [job, setJob] = useState(null)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!jobId) return

    const poll = async () => {
      try {
        const { data } = await getJobStatus(jobId)
        setJob(data)

        if (data.status === 'ready') {
          clearInterval(intervalRef.current)
          onReady?.(data)
        } else if (data.status === 'done') {
          clearInterval(intervalRef.current)
          onDone?.(data)
        } else if (data.status === 'error') {
          clearInterval(intervalRef.current)
          onError?.(data.error)
        }
      } catch (err) {
        clearInterval(intervalRef.current)
        onError?.(err.message)
      }
    }

    poll()
    intervalRef.current = setInterval(poll, 1200)

    return () => clearInterval(intervalRef.current)
  }, [jobId])

  return job
}
