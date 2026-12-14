import { describe, expect, it } from 'vitest'
import { foulLabel } from './fouls'

describe('foulLabel', () => {
  it('maps real codes to Dutch names', () => {
    expect(foulLabel('P')).toBe('P')
    expect(foulLabel('P2')).toBe('P2')
    expect(foulLabel('P1')).toBe('P1')
    expect(foulLabel('(T1)')).toBe('Technische fout (speler, cat. 1)')
    expect(foulLabel('T', 2)).toBe('Technische fout (speler, cat. 2)')
    expect(foulLabel('C')).toBe('Technische fout (coach, cat. 1)')
    expect(foulLabel('B1')).toBe('Technische fout (bank, cat. 1)')
    expect(foulLabel('DI2')).toBe('Disruptieve fout')
    expect(foulLabel('FL2')).toBe('Flagrante fout')
    expect(foulLabel('D2')).toBe('Diskwalificerende fout')
    expect(foulLabel('XX9')).toBe('Fout (XX9)')
  })
})
