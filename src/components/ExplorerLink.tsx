import React from 'react'
import { explorerUrl } from '../lib/explorer'

export const ExplorerLink: React.FC<{ type: 'tx' | 'address'; value: string }> = ({ type, value }) => {
  const url = explorerUrl(type, value)
  return (
    <a className="link" href={url} target="_blank" rel="noreferrer">View on Explorer</a>
  )
}
