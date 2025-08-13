import { cluster } from './solana'

export function explorerUrl(type: 'tx'|'address', value: string) {
  const c = cluster()
  const base = `https://explorer.solana.com/${type}/${value}`
  return c === 'mainnet-beta' ? base : `${base}?cluster=${c}`
}
