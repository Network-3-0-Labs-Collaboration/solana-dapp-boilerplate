// Polyfills/shims to make Solana/Metaplex/browser crypto happy in Vite
import { Buffer } from 'buffer'
import process from 'process'

if (!('Buffer' in window)) {
  // @ts-ignore
  window.Buffer = Buffer
}
// @ts-ignore
window.process = process
