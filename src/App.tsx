/**
 * Root component (keep at src/App.tsx per README)
 *
 * This app is a boilerplate to kickstart Solana dApp development.
 * It includes:
 *  - Network selector (devnet/testnet/mainnet-beta) with persistence
 *  - Explorer links
 *  - Global toasts + activity log
 *  - Wallet keystore without initial password auth (device key only)
 *  - Create/import/export wallets, balances, devnet airdrop
 *  - Wallet groups with drag-and-drop and group filter
 *  - Cross-browser sync to PocketBase (encrypted snapshot)
 *  - Backup/restore (encrypted using the Vault Sync Key)
 *  - Inactivity auto-lock (clears in-memory decrypted caches)
 */

import React, { useEffect, useMemo, useState } from 'react'
import { NetworkSelector } from './components/NetworkSelector'
import { Toaster, useToast } from './components/Toaster'
import { ExplorerLink } from './components/ExplorerLink'
import { ActivityLog } from './components/ActivityLog'
import { AirdropDevnet } from './components/AirdropDevnet'
import { WalletList } from './components/WalletList'
import { WalletGroups } from './components/WalletGroups'
import { Balance } from './components/Balance'
import { KeystoreShell } from './root/KeystoreShell'
import { eventBus } from './lib/eventBus'
import { useSnapshotSync } from './lib/sync'
import { backupToFile, restoreFromFile } from './lib/backup'
import { getActiveWallet, useAppStore } from './lib/storage'
import { cluster as clusterLabel } from './lib/solana'
import { v4 as uuidv4 } from 'uuid'

export default function App() {
  const { toast } = useToast()
  const store = useAppStore()
  const [vaultKey, setVaultKey] = useState<string>(() => {
    const k = localStorage.getItem('vault.sync.key')
    if (k) return k
    const gen = crypto.getRandomValues(new Uint8Array(32))
    const b64 = btoa(String.fromCharCode(...gen))
    localStorage.setItem('vault.sync.key', b64)
    return b64
  })

  // Cross-browser sync with PocketBase
  const sync = useSnapshotSync(vaultKey)

  // Auto-lock after inactivity (15 minutes by default)
  useEffect(() => {
    let timer: number | undefined
    const reset = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        eventBus.emit('LOCK_NOW')
      }, 15 * 60 * 1000)
    }
    const evts: Array<keyof DocumentEventMap> = ['click', 'keydown', 'mousemove', 'scroll', 'visibilitychange']
    evts.forEach(e => document.addEventListener(e, reset, { passive: true }))
    reset()
    return () => evts.forEach(e => document.removeEventListener(e, reset))
  }, [])

  const active = getActiveWallet()

  const onBackup = async () => {
    const file = await backupToFile(vaultKey)
    toast('Backup created', { type: 'success' })
    // Trigger browser download
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const onRestore = async (replace: boolean) => {
    const inp = document.createElement('input')
    inp.type = 'file'
    inp.accept = '.json'
    inp.onchange = async () => {
      const file = inp.files?.[0]
      if (!file) return
      try {
        await restoreFromFile(file, vaultKey, { replace })
        toast('Restore complete', { type: 'success' })
      } catch (e: any) {
        toast('Restore failed: ' + e.message, { type: 'error' })
      }
    }
    inp.click()
  }

  return (
    <KeystoreShell>
      <div className="max-w-6xl mx-auto p-4 space-y-4">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">Solana dApp Boilerplate</h1>
            <span className="badge">{clusterLabel()}</span>
          </div>
          <div className="flex items-center gap-2">
            <NetworkSelector />
            <button className="btn" onClick={() => navigator.clipboard.writeText(vaultKey)}>Copy Vault Sync Key</button>
            <button className="btn" onClick={onBackup}>Backup</button>
            <button className="btn" onClick={() => onRestore(false)}>Restore (merge)</button>
            <button className="btn" onClick={() => onRestore(true)}>Restore (replace)</button>
          </div>
        </header>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-4">
            <div className="card">
              <h2 className="text-lg font-medium mb-3">Wallets</h2>
              <WalletList />
              {active && (
                <div className="mt-4 flex items-center gap-3">
                  <Balance />
                  <AirdropDevnet />
                  <ExplorerLink type="address" value={active.publicKey} />
                </div>
              )}
            </div>

            <div className="card">
              <WalletGroups />
            </div>
          </div>

          <div className="space-y-4">
            <div className="card">
              <h2 className="text-lg font-medium mb-3">Activity</h2>
              <ActivityLog />
            </div>

            <div className="card">
              <h2 className="text-lg font-medium mb-3">Sync</h2>
              <div className="space-y-2 text-sm">
                <div>Vault ID: <span className="font-mono">{sync.vaultId ?? '—'}</span></div>
                <div>Status: <span className="badge">{sync.status}</span></div>
                <div className="flex items-center gap-2">
                  <button className="btn" onClick={sync.pull}>Pull now</button>
                  <button className="btn" onClick={sync.push}>Push now</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Toaster />
    </KeystoreShell>
  )
}
