import { fetchMatch, fetchReport } from './api'
import { authScope } from './authHeader'
import { getReport, putReport } from './cache'
import type { Report } from './types'

export interface ReportResult {
  report: Report | null
  /** when the data was fetched from the API */
  at: number
  fromCache: boolean
}

/**
 * Finished reports are cached by match id and lastUpdated, offline falls back to the cache.
 * Cached separately per auth scope so a manually entered AuthHeader never mixes with anonymous data.
 */
export async function loadReport(guid: string): Promise<ReportResult> {
  const scope = authScope()
  const cached = await getReport(guid, scope)
  try {
    const { lastUpdated } = await fetchMatch(guid)
    if (cached && cached.lastUpdated === (lastUpdated ?? null)) {
      return { report: cached.report, at: cached.at, fromCache: true }
    }
    const report = await fetchReport(guid)
    await putReport(guid, scope, lastUpdated ?? null, report)
    return { report, at: Date.now(), fromCache: false }
  } catch (err) {
    if (cached) return { report: cached.report, at: cached.at, fromCache: true }
    throw err
  }
}
