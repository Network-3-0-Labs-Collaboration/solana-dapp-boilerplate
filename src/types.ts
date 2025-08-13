export type StoredWallet = { publicKey: string; secretKey: number[]; label: string }
export type WalletMeta = { publicKey: string; label: string }
export type ActivityItem = { ts: number; msg: string }
export type Snapshot = {
  version: number
  wallets: StoredWallet[]
  groups: { id: string; name: string; members: string[] }[]
}
