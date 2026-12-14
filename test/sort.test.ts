import { describe, expect, it } from 'vitest'
import { sortRows, toggleSort } from '../src/sort'

describe('sortRows', () => {
  const rows = [{ n: '10', name: 'émile', pts: 5 }, { n: '9', name: 'Zed', pts: 12 }, { n: '2', name: 'Anna', pts: 5 }]
  it('sorts numeric strings naturally and numbers numerically', () => {
    expect(sortRows(rows, { key: 'n', dir: 'asc' }).map((r) => r.n)).toEqual(['2', '9', '10'])
    expect(sortRows(rows, { key: 'pts', dir: 'desc' }, 'name').map((r) => r.name)).toEqual(['Zed', 'Anna', 'émile'])
  })
  it('sorts names locale-aware', () => {
    expect(sortRows(rows, { key: 'name', dir: 'asc' }).map((r) => r.name)).toEqual(['Anna', 'émile', 'Zed'])
  })
  it('toggles direction and picks default per column', () => {
    expect(toggleSort({ key: 'pts', dir: 'desc' }, 'pts', ['name'])).toEqual({ key: 'pts', dir: 'asc' })
    expect(toggleSort({ key: 'pts', dir: 'desc' }, 'name', ['name'])).toEqual({ key: 'name', dir: 'asc' })
  })
})
