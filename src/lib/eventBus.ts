type Handler = (...args: any[]) => void
const map = new Map<string, Set<Handler>>()

export const eventBus = {
  on(evt: string, fn: Handler) {
    let s = map.get(evt)
    if (!s) { s = new Set(); map.set(evt, s) }
    s.add(fn)
    return () => s!.delete(fn)
  },
  emit(evt: string, ...args: any[]) {
    const s = map.get(evt); if (!s) return
    for (const fn of s) fn(...args)
  }
}
