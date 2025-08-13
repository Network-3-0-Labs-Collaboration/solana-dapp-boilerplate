import React, { useState } from 'react'
import { cluster, getConnection, getKeypair } from '../lib/solana'
import { getActiveWallet } from '../lib/storage'
import { ExplorerLink } from './ExplorerLink'
import { addActivity } from '../lib/storage'

export const AirdropDevnet: React.FC = () => {
  const [state, setState] = useState<'idle'|'requesting'|'confirming'|'done'|'error'>('idle')
  const [sig, setSig] = useState<string | null>(null)

  const visible = cluster() === 'devnet'

  const go = async () => {
    if (!visible) return
    const w = getActiveWallet()
    if (!w) return alert('No active wallet')
    try {
      setState('requesting')
      const conn = getConnection()
      const lamports = 1_000_000_000 // 1 SOL
      const signature = await conn.requestAirdrop(w.publicKey, lamports)
      setState('confirming')
      await conn.confirmTransaction(signature, 'confirmed')
      setSig(signature)
      setState('done')
      addActivity('Devnet airdrop 1 SOL')
    } catch (e) {
      console.error(e)
      setState('error')
    }
  }

  if (!visible) return null

  return (
    <div className="flex items-center gap-2">
      <button className="btn" onClick={go} disabled={state==='requesting' || state==='confirming'}>Devnet Airdrop</button>
      {state !== 'idle' && <span className="badge">{state}</span>}
      {sig && <ExplorerLink type="tx" value={sig} />}
    </div>
  )
}
