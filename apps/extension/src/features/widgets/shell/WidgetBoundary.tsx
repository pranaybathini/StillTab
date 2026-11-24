import { Component, type ReactNode } from 'react'

/** A failing widget shows a quiet message instead of taking the page down. */
export class WidgetBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <div className="grid gap-2 py-4 text-center">
          <p className="text-base text-fg">{this.props.name} couldn’t load.</p>
          <button
            type="button"
            className="text-sm text-fg-muted underline underline-offset-4 hover:text-fg"
            onClick={() => this.setState({ failed: false })}
          >
            Try again
          </button>
        </div>
      )
    return this.props.children
  }
}
