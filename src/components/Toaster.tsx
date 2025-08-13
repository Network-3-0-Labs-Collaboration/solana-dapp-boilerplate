import React, { createContext, useContext, useEffect, useState } from 'react'

type Toast = { id: string; msg: string; type: 'success' | 'error' | 'info' | 'progress' }
const Ctx = createContext<{ toast: (msg: string, opts?: Partial<Toast>) => void }>({ toast: () => {} })

export const Toaster: React.FC = () => {
  const [list, setList] = useState<Toast[]>([])
  useEffect(() => {
    const i = setInterval(() => setList(l => l.slice(1)), 3000)
    return () => clearInterval(i)
  }, [])
  return (
    <div className="fixed bottom-4 right-4 space-y-2 z-50">
      {list.map(t => (
        <div key={t.id} className="px-3 py-2 rounded-xl shadow text-white"
          style={{ background: t.type === 'error' ? '#ef4444' : t.type === 'success' ? '#22c55e' : t.type === 'progress' ? '#0ea5e9' : '#334155' }}>
          {t.msg}
        </div>
      ))}
    </div>
  )
}

export const ToastProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [list, setList] = useState<Toast[]>([])
  const toast = (msg: string, opts?: Partial<Toast>) => setList(l => [...l, { id: Math.random().toString(36).slice(2), msg, type: 'info', ...opts }])
  return (
    <Ctx.Provider value={{ toast }}>
      <Toaster />
      {children}
    </Ctx.Provider>
  )
}

export const useToast = () => {
  const [list, setList] = useState<Toast[]>([])
  const toast = (msg: string, opts?: Partial<Toast>) => {
    const t = { id: Math.random().toString(36).slice(2), msg, type: 'info' as const, ...opts }
    setList(l => [...l, t])
    // fire global custom event to render toaster
    const ev = new CustomEvent('toast:add', { detail: t })
    window.dispatchEvent(ev)
  }
  useEffect(() => {
    const onAdd = (e: any) => setList(l => [...l, e.detail])
    window.addEventListener('toast:add', onAdd)
    return () => window.removeEventListener('toast:add', onAdd)
  }, [])
  return { toast }
}
