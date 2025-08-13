import { PublicKey } from '@solana/web3.js'
import { create } from './tinyStore'
import type { ActivityItem } from '../types'

type Group = { id: string; name: string; members: string[] }

function readGroups(): Group[] {
  const raw = localStorage.getItem('groups.v1')
  return raw ? JSON.parse(raw) : []
}

export const useAppStore = create<{ tick: number; activity: ActivityItem[]; bump: () => void; groups: Group[]; setGroups: (g: Group[]) => void }>(set => ({
  tick: 0,
  activity: [],
  groups: readGroups(),
  bump: () => set(s => ({ tick: s.tick + 1 })),
  setGroups: (g: Group[]) => { localStorage.setItem('groups.v1', JSON.stringify(g)); set({ groups: g }) }
}))

export function addActivity(msg: string) {
  const item = { ts: Date.now(), msg }
  const listRaw = localStorage.getItem('activity.v1')
  const list = listRaw ? JSON.parse(listRaw) as ActivityItem[] : []
  list.unshift(item)
  localStorage.setItem('activity.v1', JSON.stringify(list.slice(0, 200)))
  useAppStore.getState().bump()
}

export function getActiveWallet(): { publicKey: string; toString(): string } | null {
  const pub = localStorage.getItem('active.pubkey')
  if (!pub) return null
  try {
    return new PublicKey(pub)
  } catch {
    return null
  }
}
