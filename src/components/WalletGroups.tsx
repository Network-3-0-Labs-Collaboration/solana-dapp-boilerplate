import React, { useMemo, useState } from 'react'
import { DndContext, useDroppable, useDraggable, DragEndEvent } from '@dnd-kit/core'
import { keystore } from '../lib/keystore'
import { useAppStore } from '../lib/storage'
import { addActivity } from '../lib/storage'

type Group = { id: string; name: string; members: string[] }

const useGroups = () => {
  const s = useAppStore()
  const groups = s.groups
  const setGroups = s.setGroups
  return { groups, setGroups }
}

export const WalletGroups: React.FC = () => {
  const s = useAppStore()
  const { groups, setGroups } = useGroups()
  const [name, setName] = useState('')

  const addGroup = () => {
    const g: Group = { id: crypto.randomUUID(), name: name || 'New Group', members: [] }
    setGroups([...groups, g])
    setName('')
    addActivity('Created group')
  }

  const onDragEnd = (ev: DragEndEvent) => {
    const sourcePub = ev.active.id as string
    const destId = ev.over?.id as string | undefined
    if (!destId) return
    const next = groups.map(g => ({ ...g, members: g.members.filter(m => m !== sourcePub) }))
    const i = next.findIndex(g => g.id === destId)
    if (i >= 0) next[i].members.push(sourcePub)
    setGroups(next)
    addActivity('Moved wallet between groups')
  }

  const unassigned = keystore.list().map(w => w.publicKey).filter(pub => !groups.some(g => g.members.includes(pub)))

  return (
    <div>
      <h2 className="text-lg font-medium mb-3">Wallet Groups</h2>
      <div className="flex gap-2 mb-3">
        <input className="input" placeholder="Group name" value={name} onChange={e => setName(e.target.value)} />
        <button className="btn" onClick={addGroup}>Add group</button>
      </div>

      <DndContext onDragEnd={onDragEnd}>
        <div className="grid md:grid-cols-3 gap-3">
          <DropZone id="unassigned" title={`Unassigned (${unassigned.length})`}>
            <div className="space-y-2">
              {unassigned.map(pub => <Draggable key={pub} id={pub} label={pub} />)}
            </div>
          </DropZone>
          {groups.map(g => (
            <DropZone key={g.id} id={g.id} title={`${g.name} (${g.members.length})`}>
              <div className="space-y-2">
                {g.members.map(pub => <Draggable key={pub} id={pub} label={pub} />)}
              </div>
            </DropZone>
          ))}
        </div>
      </DndContext>
    </div>
  )
}

const DropZone: React.FC<{ id: string; title: string; children?: React.ReactNode }> = ({ id, title, children }) => {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div ref={setNodeRef} className={"rounded-2xl border p-3 min-h-[140px] bg-white " + (isOver ? 'outline outline-2 outline-black' : 'border-slate-200')}>
      <div className="text-sm font-medium mb-2">{title}</div>
      {children}
    </div>
  )
}

const Draggable: React.FC<{ id: string; label: string }> = ({ id, label }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id })
  return (
    <div ref={setNodeRef} style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, opacity: isDragging ? 0.5 : 1 }}
      {...listeners} {...attributes}
      className="flex items-center justify-between rounded-xl border border-slate-200 px-2 py-1 bg-slate-50">
      <span className="font-mono text-xs">{label.slice(0,8)}…{label.slice(-6)}</span>
      <span className="pill bg-slate-200">drag</span>
    </div>
  )
}
