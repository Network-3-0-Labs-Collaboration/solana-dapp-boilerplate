import React from 'react'
import { setCluster, cluster } from '../lib/solana'

export const NetworkSelector: React.FC = () => {
  const [value, setValue] = React.useState(cluster())

  const onChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setValue(e.target.value as any)
    setCluster(e.target.value as any)
  }

  return (
    <select className="input" value={value} onChange={onChange} title="Select Solana cluster">
      <option value="devnet">devnet</option>
      <option value="testnet">testnet</option>
      <option value="mainnet-beta">mainnet-beta</option>
    </select>
  )
}
