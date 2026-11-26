import { describe, expect, test } from 'bun:test'
import { amountOk, findMaxQuotable, MAX_PARTS, planParts, safeChunk } from './swapSplit'

const usdc = (n: number) => BigInt(Math.round(n * 1e6))

describe('swap splitting', () => {
  test('finds the largest size that still quotes', async () => {
    const limit = usdc(10)
    const found = await findMaxQuotable(usdc(11), (a) => Promise.resolve(a <= limit))
    expect(found <= limit).toBe(true)
    expect(found >= usdc(5)).toBe(true)
  })

  test('narrows close to the limit for a large request', async () => {
    const limit = usdc(10)
    const found = await findMaxQuotable(usdc(40), (a) => Promise.resolve(a <= limit))
    expect(found <= limit).toBe(true)
    expect(found >= usdc(9)).toBe(true)
  })

  test('returns zero when nothing small quotes either', async () => {
    expect(await findMaxQuotable(usdc(50), () => Promise.resolve(false))).toBe(0n)
  })

  test('plans parts that add up and respect the cap', () => {
    const parts = planParts(usdc(25), usdc(10))
    expect(parts).toEqual([usdc(10), usdc(10), usdc(5)])
    expect(parts.reduce((s, p) => s + p, 0n)).toBe(usdc(25))
    expect(planParts(usdc(10), usdc(10))).toEqual([usdc(10)])
    expect(planParts(usdc(1000), usdc(1))).toEqual([])
    expect(planParts(usdc(MAX_PARTS), usdc(1)).length).toBe(MAX_PARTS)
    expect(planParts(0n, usdc(1))).toEqual([])
    expect(planParts(usdc(5), 0n)).toEqual([])
  })

  test('safe chunk keeps headroom and a tidy figure', () => {
    expect(safeChunk(usdc(10))).toBe(usdc(9.5))
    expect(safeChunk(usdc(9.97))).toBe(usdc(9.4))
    expect(safeChunk(50n)).toBe(47n)
  })
})

describe('amount input', () => {
  test('accepts any positive amount with one or more digits, not only single digits', () => {
    for (const v of ['1', '5', '10', '11', '25', '100', '1000.5', '1.5', '0.000001', '.5', '10.']) expect(amountOk(v, 6)).toBe(true)
  })
  test('rejects empty, zero, text, too many decimals and negatives', () => {
    for (const v of ['', '.', '0', '0.0', 'abc', '1e3', '-5', '1.2.3', '0.0000001']) expect(amountOk(v, 6)).toBe(false)
    expect(amountOk('0.00000001', 8)).toBe(true)
    expect(amountOk('0.000000001', 8)).toBe(false)
  })
})
