import React from 'react'

export class ErrorBoundary extends React.Component<React.PropsWithChildren, { error?: Error }> {
  state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: any) {
    console.error('App error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-6">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <pre className="bg-slate-100 p-3 rounded">{String(this.state.error)}</pre>
          <button className="btn mt-3" onClick={() => location.reload()}>Reload</button>
        </div>
      )
    }
    return this.props.children
  }
}
