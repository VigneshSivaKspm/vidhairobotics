import { Component, type ErrorInfo, type ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center" role="alert">
        <TriangleAlert className="mb-4 text-sun" size={40} />
        <h1 className="text-xl font-extrabold">Something went wrong on this page</h1>
        <p className="mt-2 text-sm text-muted">Your data is safe. Reload the page to try again.</p>
        <div className="mt-6 flex gap-2">
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="btn btn-outline" href="/">
            Go to home
          </a>
        </div>
      </div>
    )
  }
}
