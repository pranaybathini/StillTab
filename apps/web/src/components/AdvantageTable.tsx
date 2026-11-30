import { Check, X } from '@phosphor-icons/react/dist/ssr'
import type { Advantage, AdvantageGroup } from '@/lib/advantages'

/** Stilltab against "most new tabs": every row is something only Stilltab column has. */
export function AdvantageTable({ groups }: { groups: AdvantageGroup[] | { group?: undefined; items: Advantage[] }[] }) {
  return (
    <div className="overflow-x-auto rounded-3xl ring-1 ring-line">
      <table className="w-full text-left sm:min-w-[520px]">
        <thead className="bg-surface text-sm">
          <tr>
            <th scope="col" className="p-4 font-medium text-fg-muted">
              Feature
            </th>
            <th scope="col" className="w-20 p-3 font-semibold text-accent sm:w-32 sm:p-4">
              Stilltab
            </th>
            <th scope="col" className="w-20 p-3 font-medium text-fg-muted sm:w-36 sm:p-4">
              Most new tabs
            </th>
          </tr>
        </thead>
        {groups.map((g, gi) => (
          <tbody key={g.group ?? gi} className="divide-y divide-line">
            {g.group && (
              <tr>
                <th
                  colSpan={3}
                  scope="colgroup"
                  className="bg-surface-2/60 px-4 pt-6 pb-2 text-xs font-semibold tracking-wide text-fg-subtle uppercase"
                >
                  {g.group}
                </th>
              </tr>
            )}
            {g.items.map((a) => (
              <tr key={a.title}>
                <th scope="row" className="p-4 font-normal">
                  <span className="block text-fg">{a.title}</span>
                  <span className="block text-sm text-fg-subtle">{a.detail}</span>
                </th>
                <td className="bg-accent-soft p-3 sm:p-4">
                  <Check size={18} weight="bold" className="text-accent" aria-label="Yes" />
                </td>
                <td className="p-3 sm:p-4">
                  <X size={18} className="text-fg-subtle" aria-label="No" />
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}
