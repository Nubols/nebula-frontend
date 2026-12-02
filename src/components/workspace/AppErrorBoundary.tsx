import { Component, type ReactNode } from 'react'

export class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <main
        role="alert"
        className="fixed inset-0 flex items-center justify-center bg-[var(--color-surface-sidebar)] p-6 text-[var(--color-text-primary)]"
      >
        <div className="max-w-lg rounded-xl border border-[var(--color-border-subtle)] p-6">
          <h1 className="text-xl font-semibold">
            Nubols couldn’t open this screen
          </h1>
          <p className="mt-3 text-sm text-[var(--color-text-muted)]">
            The interface encountered an error. Reload to try again.
          </p>
          <pre className="mt-4 whitespace-pre-wrap break-words text-xs text-[var(--color-text-muted)]">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-[var(--color-control-primary)] px-4 py-2 text-sm text-[var(--color-control-on-primary)]"
          >
            Reload Nubols
          </button>
        </div>
      </main>
    )
  }
}
