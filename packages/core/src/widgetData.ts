/**
 * Per-widget data: one bucket per widget id, then one value per declared field.
 * A new declarative widget stores its data here, so adding one needs no new
 * `Workspace` key, schema entry or migration. Values are small by contract
 * (large or disposable data belongs in a widget's `cache`, never exported).
 */
export type WidgetData = Record<string, Record<string, unknown>>

// Own-property checks: ids and field names come from definitions, so never walk the prototype chain.
const own = (o: object, k: string) => Object.hasOwn(o, k)

export const readWidgetData = (data: WidgetData, widget: string, field: string): unknown =>
  own(data, widget) && own(data[widget], field) ? data[widget][field] : undefined

export const writeWidgetData = (data: WidgetData, widget: string, field: string, value: unknown): WidgetData => ({
  ...data,
  [widget]: { ...(own(data, widget) ? data[widget] : {}), [field]: value },
})

/** Forget everything a widget stored (for example when it is removed). */
export const clearWidgetData = (data: WidgetData, widget: string): WidgetData => {
  if (!own(data, widget)) return data
  const { [widget]: _removed, ...rest } = data
  return rest
}
