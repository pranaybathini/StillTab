/** A calm inline message: used for setup gaps and errors, never a toast. */
export function Notice({ title, children, tone = 'info' }: { title: string; children?: React.ReactNode; tone?: 'info' | 'error' }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-3xl p-6 ring-1 ${tone === 'error' ? 'bg-red-500/8 ring-red-500/30' : 'bg-surface ring-line'}`}
    >
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-fg-muted">{children}</div>}
    </div>
  )
}
