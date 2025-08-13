/**
 * KeystoreShell provides global lock/unlock and ensures fragile deps are lazy-loaded.
 * There is NO initial password prompt in this boilerplate.
 * Secrets are encrypted-at-rest with a device-bound key stored in IndexedDB.
 */
import React, { useEffect, useState } from 'react'
import { eventBus } from '../lib/eventBus'
import { keystore } from '../lib/keystore'

export const KeystoreShell: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    const off = eventBus.on('LOCK_NOW', () => {
      keystore.lock()
      setLocked(true)
    })
    return off
  }, [])

  const unlock = async () => {
    await keystore.unlock()
    setLocked(false)
  }

  return (
    <div>
      {locked && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card max-w-md">
            <h2 className="text-lg font-medium">Vault Locked</h2>
            <p className="text-sm text-slate-600 mt-1">Secrets cleared from memory due to inactivity. Click unlock to continue.</p>
            <div className="mt-3 flex gap-2">
              <button className="btn btn-primary" onClick={unlock}>Unlock</button>
              <button className="btn" onClick={() => location.reload()}>Reload</button>
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  )
}
