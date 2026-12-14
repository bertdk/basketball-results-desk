import { openDB, type DBSchema } from 'idb'
import type { Report, Series } from './types'

type Scope = 'auth' | 'anon'
interface ReportEntry { id: string; guid: string; scope: Scope; lastUpdated: string | null; report: Report | null; at: number }

interface Schema extends DBSchema {
  reports: { key: string; value: ReportEntry }
  series: { key: string; value: Series }
}

const reportId = (guid: string, scope: Scope) => `${guid}::${scope}`

const db = openDB<Schema>('basketball-stats', 2, {
  upgrade(d, oldVersion) {
    // v2 re-keys reports by guid+scope so header and no-header data never mix; the cache is best-effort, so just reset it.
    if (oldVersion < 2 && d.objectStoreNames.contains('reports')) d.deleteObjectStore('reports')
    if (!d.objectStoreNames.contains('reports')) d.createObjectStore('reports', { keyPath: 'id' })
    if (!d.objectStoreNames.contains('series')) d.createObjectStore('series')
  },
})

export async function getSeries(): Promise<Series | undefined> {
  try { return await (await db).get('series', 'current') } catch { return undefined }
}
export async function putSeries(s: Series) {
  try { await (await db).put('series', s, 'current') } catch { /* cache is best-effort */ }
}
export async function getReport(guid: string, scope: Scope) {
  try { return await (await db).get('reports', reportId(guid, scope)) } catch { return undefined }
}
export async function putReport(guid: string, scope: Scope, lastUpdated: string | null, report: Report | null) {
  try { await (await db).put('reports', { id: reportId(guid, scope), guid, scope, lastUpdated, report, at: Date.now() }) } catch { /* best-effort */ }
}
