import React, { useEffect, useState } from 'react'
import { getActiveWallet } from '../lib/storage'
import { getConnection } from '../lib/solana'

export const Balance: React.FC = () => {
  const [lamports, setLamports] = useState<number | null>(null)

  const refresh = async () => {
    const w = getActiveWallet()
    if (!w) return
    const conn = getConnection()
    const v = await conn.getBalance(w.publicKey, { commitment: 'confirmed' })
    setLamports(v)
  }

  useEffect(() => { refresh() }, [])

  if (lamports == null) return <button className="btn" onClick={refresh}>Fetch balance</button>
  return (
    <div className="flex items-center gap-2">
      <div className="badge">{(lamports/1e9).toFixed(4)} SOL</div>
      <button className="btn" onClick={refresh}>Refresh</button>
    </div>
  )
}
