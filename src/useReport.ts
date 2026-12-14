import { useEffect, useState } from 'react'
import { loadReport, type ReportResult } from './reports'

export function useReport(guid: string | null) {
  const [state, setState] = useState<{ data?: ReportResult; error?: string; loading: boolean }>({ loading: !!guid })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!guid) return
    let cancelled = false
    setState({ loading: true })
    loadReport(guid).then(
      (data) => !cancelled && setState({ data, loading: false }),
      (e) => !cancelled && setState({ error: e instanceof Error ? e.message : 'Laden mislukt', loading: false }),
    )
    return () => { cancelled = true }
  }, [guid, tick])
  return { ...state, retry: () => setTick((t) => t + 1) }
}
