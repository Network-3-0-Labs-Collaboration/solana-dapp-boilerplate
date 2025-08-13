/**
 * Keystore:
 *  - Stores only ciphertext (no plaintext secrets at rest)
 *  - Encrypts with a device-bound AES-GCM key (no password)
 *  - Provides lock/unlock to clear in-memory caches
 *  - Exports single-wallet encrypted JSON (for safe transport)
 */

import { Keypair, PublicKey } from '@solana/web3.js'
import { decryptJson, encryptJson, clearDeviceKeyFromMemory } from './crypto'
import { useAppStore } from './storage'
import type { StoredWallet } from '../types'

type VaultRecord = { nonce: string; data: string }
type KeystoreDB = { [pub: string]: VaultRecord }

const STORAGE_KEY = 'vault.keystore.v1'

let cache = new Map<string, Uint8Array>() // decrypted secret keys in-memory

function readDB(): KeystoreDB {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw) : {}
}

function writeDB(db: KeystoreDB) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  useAppStore.getState().bump()
}

async function encryptWallet(w: StoredWallet): Promise<VaultRecord> {
  return await encryptJson(w)
}

async function decryptWallet(rec: VaultRecord): Promise<StoredWallet> {
  return await decryptJson<StoredWallet>(rec)
}

export const keystore = {
  async saveWallet(w: StoredWallet) {
    const db = readDB()
    db[w.publicKey] = await encryptWallet(w)
    writeDB(db)
    cache.set(w.publicKey, new Uint8Array(w.secretKey))
  },
  list(): { publicKey: string; label: string }[] {
    const db = readDB()
    return Object.keys(db).map(pub => {
      const meta = tryPeekMeta(db[pub])
      return { publicKey: pub, label: meta?.label ?? 'Wallet' }
    })
  },
  async exportEncrypted(pub: string) {
    const db = readDB()
    const rec = db[pub]
    if (!rec) throw new Error('Wallet not found')
    return { type: 'wallet.enc.v1', ...rec }
  },
  async deleteWallet(pub: string) {
    const db = readDB()
    delete db[pub]
    writeDB(db)
    cache.delete(pub)
    if (localStorage.getItem('active.pubkey') === pub) localStorage.removeItem('active.pubkey')
  },
  async unlock() {
    // just ensure device key is loaded (no UI prompt)
    return
  },
  lock() {
    cache.clear()
    clearDeviceKeyFromMemory()
  },
  async getKeypair(pub: string): Promise<Keypair> {
    const cached = cache.get(pub)
    if (cached) return Keypair.fromSecretKey(cached)
    const db = readDB()
    const rec = db[pub]; if (!rec) throw new Error('Not found')
    const w = await decryptWallet(rec)
    const arr = new Uint8Array(w.secretKey)
    cache.set(pub, arr)
    return Keypair.fromSecretKey(arr)
  }
}

function tryPeekMeta(rec: VaultRecord): { label?: string } | null {
  try {
    // DO NOT fully decrypt without device key; assume label is not available without decryption.
    // For simplicity we return undefined label here.
    return {}
  } catch { return null }
}

export async function exportSnapshot(): Promise<string> {
  const db = readDB()
  return JSON.stringify({ version: 1, keystore: db, groups: useAppStore.getState().groups })
}

export async function importSnapshot(json: string, replace: boolean) {
  const data = JSON.parse(json)
  if (data.version !== 1) throw new Error('Unsupported snapshot version')
  if (replace) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data.keystore || {}))
    localStorage.setItem('groups.v1', JSON.stringify(data.groups || []))
  } else {
    const db = readDB()
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...db, ...(data.keystore || {}) }))
    const groups = useAppStore.getState().groups
    localStorage.setItem('groups.v1', JSON.stringify([...(groups || []), ...((data.groups)||[])]))
  }
  useAppStore.getState().bump()
}
