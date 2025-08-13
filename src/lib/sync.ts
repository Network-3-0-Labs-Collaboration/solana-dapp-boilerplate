/**
 * PocketBase cross-browser sync (encrypted snapshot).

 * Strategy:
 *  - We derive a deterministic vaultId from the saved Vault Sync Key (first 8 chars of SHA-256 for demo)
 *  - We store the full snapshot in a PocketBase collection (default: sahm_vaults)
 *  - Server never sees plaintext private keys (we store the same encrypted keystore JSON)
 *
 * NOTE: Configure CORS and auth rules on your PocketBase instance before production.
 */

import PocketBase from 'pocketbase'

function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  return crypto.subtle.digest('SHA-256', data).then(buf => {
    const arr = Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, '0')).join('')
    return arr
  })
}

const PB_URL = import.meta.env.VITE_POCKETBASE_URL || ''
const PB_COLLECTION = import.meta.env.VITE_PB_VAULT_COLLECTION || 'sahm_vaults'

export function useSnapshotSync(vaultKey: string) {
  const [status, setStatus] = (window as any).React?.useState?.('idle') ?? [null, null] // not used here; see App.tsx
  let vaultId: string | null = null
  const pb = PB_URL ? new PocketBase(PB_URL) : null

  async function id() {
    if (!vaultId) {
      const hash = await sha256(vaultKey)
      vaultId = hash.slice(0, 16)
    }
    return vaultId!
  }

  async function pull() {
    if (!pb) return
    const vid = await id()
    try {
      const rec = await pb.collection(PB_COLLECTION).getFirstListItem(`vaultId="${vid}"`)
      if (!rec) return
      localStorage.setItem('vault.keystore.v1', rec.keystore_json)
      localStorage.setItem('groups.v1', rec.groups_json)
      setStatus && setStatus('pulled')
    } catch (e) {
      // first time: no record found
      setStatus && setStatus('pull-miss')
    }
  }

  async function push() {
    if (!pb) return
    const vid = await id()
    const keystore_json = localStorage.getItem('vault.keystore.v1') || '{}'
    const groups_json = localStorage.getItem('groups.v1') || '[]'
    const payload = { vaultId: vid, keystore_json, groups_json }
    try {
      // upsert by vaultId
      const list = await pb.collection(PB_COLLECTION).getList(1, 1, { filter: `vaultId="${vid}"` })
      if (list.items.length) {
        await pb.collection(PB_COLLECTION).update(list.items[0].id, payload)
      } else {
        await pb.collection(PB_COLLECTION).create(payload)
      }
      setStatus && setStatus('pushed')
    } catch (e) {
      setStatus && setStatus('push-error')
    }
  }

  // Auto push on changes
  const poll = () => {
    if (!pb) return
    let last = localStorage.getItem('sync.last') || '0'
    setInterval(async () => {
      const cur = JSON.stringify({ k: localStorage.getItem('vault.keystore.v1'), g: localStorage.getItem('groups.v1') })
      if (cur !== last) {
        await push()
        last = cur
        localStorage.setItem('sync.last', last)
      }
    }, 5000)
  }
  poll()

  return { status: 'idle', vaultId: null as any, pull, push }
}
