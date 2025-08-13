// Minimal global store (tiny Zustand-like) to avoid extra deps
import React from 'react'

type Setter<S> = (fn: (s: S) => S) => void

export function create<S>(init: (set: Setter<S>) => S) {
  let state: S
  const listeners = new Set<() => void>()
  const set: Setter<S> = (fn) => { state = fn(state); listeners.forEach(l => l()) }
  state = init(set)
  return function useStore<T = S>(selector: (s: S) => T = (s:any)=>s) {
    const [snap, setSnap] = React.useState(selector(state))
    React.useEffect(() => {
      const l = () => setSnap(selector(state))
      listeners.add(l); return () => { listeners.delete(l) }
    }, [selector])
    return snap
  } as any
}
