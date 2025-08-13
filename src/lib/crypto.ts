/**
 * WebCrypto helpers for AES-GCM and a device-bound key stored in IndexedDB.
 * No password is used in this boilerplate; the device key protects ciphertext.
 */

import { get, set } from 'idb-keyval'

const DEVICE_KEY_NAME = 'device.keystore.key.v1'

let _cryptoKey: CryptoKey | null = null

export async function getDeviceKey(): Promise<CryptoKey> {
  if (_cryptoKey) return _cryptoKey
  let key = await get<CryptoKey>(DEVICE_KEY_NAME)
  if (!key) {
    key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
    await set(DEVICE_KEY_NAME, key)
  }
  _cryptoKey = key
  return key
}

export async function clearDeviceKeyFromMemory() {
  _cryptoKey = null
}

export async function encryptJson(obj: any): Promise<{ nonce: string; data: string }> {
  const key = await getDeviceKey()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const enc = new TextEncoder().encode(JSON.stringify(obj))
  const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc)
  return { nonce: btoa(String.fromCharCode(...iv)), data: btoa(String.fromCharCode(...new Uint8Array(buf))) }
}

export async function decryptJson<T = any>(payload: { nonce: string; data: string }): Promise<T> {
  const key = await getDeviceKey()
  const iv = Uint8Array.from(atob(payload.nonce), c => c.charCodeAt(0))
  const data = Uint8Array.from(atob(payload.data), c => c.charCodeAt(0))
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
  const text = new TextDecoder().decode(buf)
  return JSON.parse(text) as T
}
