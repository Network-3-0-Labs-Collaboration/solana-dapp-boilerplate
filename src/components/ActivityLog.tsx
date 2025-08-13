import React from 'react'
import { useAppStore } from '../lib/storage'

export const ActivityLog: React.FC = () => {
  const log = useAppStore(s => s.activity)
  return (
    <div className="space-y-1 text-sm max-h-64 overflow-auto">
      {log.length === 0 && <div className="text-slate-500">No recent actions.</div>}
      {log.map((a, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="badge">{new Date(a.ts).toLocaleTimeString()}</span>
          <span>{a.msg}</span>
        </div>
      ))}
    </div>
  )
}
