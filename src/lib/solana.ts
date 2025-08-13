import { clusterApiUrl, Connection, Keypair, PublicKey } from '@solana/web3.js'
import { keystore } from './keystore'

type Cluster = 'devnet' | 'testnet' | 'mainnet-beta'

export function cluster(): Cluster {
  return (localStorage.getItem('cluster') as Cluster) || 'devnet'
}

export function setCluster(c: Cluster) {
  localStorage.setItem('cluster', c)
  location.reload()
}

export function rpcForCluster(c: Cluster): string {
  const envKey = c === 'devnet' ? 'VITE_SOLANA_RPC_DEVNET' : c === 'testnet' ? 'VITE_SOLANA_RPC_TESTNET' : 'VITE_SOLANA_RPC_MAINNET'
  return import.meta.env[envKey] || clusterApiUrl(c)
}

let _conn: Connection | null = null
export function getConnection(): Connection {
  if (_conn) return _conn
  _conn = new Connection(rpcForCluster(cluster()), 'confirmed')
  return _conn
}

export function getKeypair(pub: string): Promise<Keypair> {
  return keystore.getKeypair(pub)
}

export function getExplorerBase(): string {
  const c = cluster()
  return `https://explorer.solana.com/${c === 'mainnet-beta' ? '' : c}?cluster=${c}`
}
