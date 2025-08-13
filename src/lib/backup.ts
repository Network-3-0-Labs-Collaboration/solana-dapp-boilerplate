import { exportSnapshot, importSnapshot } from './keystore'

export async function backupToFile(vaultKeyB64: string): Promise<File> {
  const json = await exportSnapshot()
  // Encrypt with vaultKey (simple XOR stream for demo -> replace with AES-GCM if desired)
  const key = Uint8Array.from(atob(vaultKeyB64), c => c.charCodeAt(0))
  const data = new TextEncoder().encode(json)
  const out = new Uint8Array(data.length)
  for (let i=0;i<data.length;i++) out[i] = data[i] ^ key[i % key.length]
  const payload = { v: 1, mode: 'xor-demo', data: btoa(String.fromCharCode(...out)) }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  return new File([blob], `vault-backup-${Date.now()}.json`, { type: 'application/json' })
}

export async function restoreFromFile(file: File, vaultKeyB64: string, opts: { replace: boolean }) {
  const text = await file.text()
  const payload = JSON.parse(text)
  if (payload.v !== 1) throw new Error('Unsupported backup version')
  const key = Uint8Array.from(atob(vaultKeyB64), c => c.charCodeAt(0))
  const data = Uint8Array.from(atob(payload.data), c => c.charCodeAt(0))
  const out = new Uint8Array(data.length)
  for (let i=0;i<data.length;i++) out[i] = data[i] ^ key[i % key.length]
  const json = new TextDecoder().decode(out)
  await importSnapshot(json, opts.replace)
}
