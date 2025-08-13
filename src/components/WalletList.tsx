import React, { useMemo, useState } from 'react'
import bs58 from 'bs58'
import { Keypair } from '@solana/web3.js'
import { useAppStore, getActiveWallet } from '../lib/storage'
import { keystore } from '../lib/keystore'
import { ExplorerLink } from './ExplorerLink'
import { addActivity } from '../lib/storage'

type ImportMode = 'base58' | 'idjson'

export const WalletList: React.FC = () => {
  const s = useAppStore()
  const [label, setLabel] = useState('')
  const [mode, setMode] = useState<ImportMode>('base58')
  const [secret, setSecret] = useState('')

  const active = getActiveWallet()

  const create = async () => {
    const kp = Keypair.generate()
    await keystore.saveWallet({ publicKey: kp.publicKey.toBase58(), secretKey: Array.from(kp.secretKey), label: label || 'New Wallet' })
    addActivity('Created new wallet')
    setLabel('')
  }

  const remove = async (pub: string) => {
    await keystore.deleteWallet(pub)
    addActivity('Deleted wallet')
  }

  const setActive = (pub: string) => {
    localStorage.setItem('active.pubkey', pub)
    addActivity('Set active wallet')
    s.bump()
  }

  const copy = async (pub: string) => {
    await navigator.clipboard.writeText(pub)
    addActivity('Copied address')
  }

  const exportEnc = async (pub: string) => {
    const enc = await keystore.exportEncrypted(pub)
    const blob = new Blob([JSON.stringify(enc, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${pub.slice(0,4)}-wallet.enc.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importFrom = async () => {
    try {
      if (mode === 'base58') {
        const bytes = bs58.decode(secret.trim())
        const kp = Keypair.fromSecretKey(bytes)
        await keystore.saveWallet({ publicKey: kp.publicKey.toBase58(), secretKey: Array.from(kp.secretKey), label: label || 'Imported' })
      } else {
        const arr = JSON.parse(secret) as number[]
        const kp = Keypair.fromSecretKey(Uint8Array.from(arr))
        await keystore.saveWallet({ publicKey: kp.publicKey.toBase58(), secretKey: Array.from(kp.secretKey), label: label || 'Imported' })
      }
      addActivity('Imported wallet')
      setSecret(''); setLabel('')
    } catch (e: any) {
      alert('Import failed: ' + e.message)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Label (optional)" value={label} onChange={e => setLabel(e.target.value)} />
        <button className="btn btn-primary" onClick={create}>Create ed25519 Wallet</button>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <div className="card">
          <h3 className="font-medium mb-2">Import Wallet</h3>
          <div className="flex gap-2 mb-2 text-sm">
            <label className="flex items-center gap-1"><input type="radio" checked={mode==='base58'} onChange={() => setMode('base58')} /> Base58 Secret</label>
            <label className="flex items-center gap-1"><input type="radio" checked={mode==='idjson'} onChange={() => setMode('idjson')} /> Solana id.json</label>
          </div>
          <textarea className="input h-24" placeholder={mode==='base58'?'Base58-encoded secret key':'[1,2,3,...]'} value={secret} onChange={e => setSecret(e.target.value)} />
          <button className="btn mt-2" onClick={importFrom}>Import</button>
        </div>

        <div className="card">
          <h3 className="font-medium mb-2">Wallets</h3>
          <div className="space-y-2 max-h-64 overflow-auto text-sm">
            {keystore.list().map(w => (
              <div key={w.publicKey} className={"flex items-center justify-between rounded-xl border p-2 " + (active?.publicKey===w.publicKey ? 'border-black' : 'border-slate-200')}>
                <div className="flex-1">
                  <div className="font-medium">{w.label}</div>
                  <div className="font-mono text-xs">{w.publicKey}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn" onClick={() => setActive(w.publicKey)}>Set active</button>
                  <button className="btn" onClick={() => copy(w.publicKey)}>Copy</button>
                  <button className="btn" onClick={() => exportEnc(w.publicKey)}>Export enc</button>
                  <button className="btn" onClick={() => remove(w.publicKey)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
