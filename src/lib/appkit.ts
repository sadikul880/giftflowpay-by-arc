import type { AppKit } from '@circle-fin/app-kit'
import { arcTestnet } from 'viem/chains'
import { createPublicClient, http, type Chain, type EIP1193Provider, type PublicClient } from 'viem'
import { arcTransport } from './transport'

/**
 * Circle App Kit is large, so it is loaded only when the swap page asks for it.
 * No kit key is used: swaps run permissionless from the browser, signed by the user's own wallet.
 */
const ARC_CHAIN_ID = arcTestnet.id
let kit: Promise<AppKit> | undefined
export function loadKit(): Promise<AppKit> {
  kit ??= import('@circle-fin/app-kit').then((m) => new m.AppKit()).catch((e: unknown) => {
    kit = undefined
    throw e
  })
  return kit
}

export async function walletAdapter(provider: EIP1193Provider) {
  const { createViemAdapterFromProvider } = await import('@circle-fin/adapter-viem-v2')
  // The kit's built-in Arc RPC (rpc.testnet.arc.network) is not reachable from browsers, which broke every transaction the
  // kit prepares (nonce, gas, receipts). Reads on Arc go through our own transport; other chains keep the kit's default.
  const getPublicClient = ({ chain }: { chain: Chain }) =>
    createPublicClient({ chain, transport: chain.id === ARC_CHAIN_ID ? arcTransport() : http() }) as PublicClient
  return createViemAdapterFromProvider({ provider, getPublicClient })
}

/** Only this exact error means "no route". Network, validation and rate-limit failures do not. */
export const isNoRoute = (e: unknown): boolean => typeof e === 'object' && e !== null && (e as { name?: unknown }).name === 'INPUT_UNSUPPORTED_ROUTE'

export function kitMessage(e: unknown): string {
  if (isNoRoute(e)) return 'No swap route exists for this pair on Arc Testnet right now. Try another pair or amount.'
  const own = typeof e === 'object' && e !== null ? (e as { message?: unknown }).message : undefined
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : typeof own === 'string' ? own : ''
  if (/user (rejected|denied|cancelled|canceled)|rejected the request|cancelled the request/i.test(msg)) return 'Request cancelled in your wallet.'
  if (/HTTP request failed|Failed to fetch|NetworkError/i.test(msg)) return 'Could not reach the Arc network service. Check your connection and try again in a moment.'
  if (/insufficient/i.test(msg)) return 'Not enough balance or not enough USDC for the network fee.'
  return msg || 'Something went wrong. Please try again.'
}
