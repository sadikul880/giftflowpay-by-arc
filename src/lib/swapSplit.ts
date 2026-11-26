import { parseUnits } from 'viem'

/**
 * Swap routes have a size limit that depends on the pool behind them: on Arc Testnet a trade of 10 USDC may quote
 * while 11 USDC has "no route". These helpers find the largest size that still quotes and split a bigger amount into
 * several trades of that size. Amounts are raw integers in the token's smallest unit.
 */

/** The most trades one split may make, so a typo never starts dozens of wallet prompts. */
export const MAX_PARTS = 20

/**
 * Largest amount (at most `total`, which is known not to quote) for which `quotes(amount)` is true, or 0n if even a
 * sixty-fourth of it does not quote. Tries halves, then narrows between the last good and bad size.
 */
export async function findMaxQuotable(total: bigint, quotes: (amount: bigint) => Promise<boolean>): Promise<bigint> {
  let bad = total
  let good = 0n
  for (let d = 2n; d <= 64n; d *= 2n) {
    const probe = total / d
    if (probe <= 0n) break
    if (await quotes(probe)) {
      good = probe
      break
    }
    bad = probe
  }
  if (good === 0n) return 0n
  for (let i = 0; i < 4 && bad - good > 1n; i++) {
    const mid = good + (bad - good) / 2n
    if (await quotes(mid)) good = mid
    else bad = mid
  }
  return good
}

/** Trades that add up to `total`, none above `max`; the last one takes the remainder. Empty if it would need too many. */
export function planParts(total: bigint, max: bigint): bigint[] {
  if (total <= 0n || max <= 0n) return []
  const count = (total + max - 1n) / max
  if (count > BigInt(MAX_PARTS)) return []
  const parts: bigint[] = []
  let left = total
  while (left > 0n) {
    const p = left > max ? max : left
    parts.push(p)
    left -= p
  }
  return parts
}

/** Round a size down to a tidy figure (about two significant digits) and keep a little headroom so each part still quotes. */
export function safeChunk(max: bigint): bigint {
  const withRoom = (max * 95n) / 100n
  if (withRoom < 100n) return withRoom
  const digits = withRoom.toString().length
  const unit = 10n ** BigInt(digits - 2)
  return (withRoom / unit) * unit
}

/** A positive amount with no more decimals than the token has. */
export function amountOk(v: string, decimals: number): boolean {
  const x = v.trim()
  if (!/^\d*\.?\d*$/.test(x) || x === '' || x === '.') return false
  if ((x.split('.')[1] ?? '').length > decimals) return false
  try {
    return parseUnits(x, decimals) > 0n
  } catch {
    return false
  }
}
