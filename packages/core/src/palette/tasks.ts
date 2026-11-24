/** `task: buy milk` (or `todo:`, `add task`) in the palette adds a task. Returns the title, or null. */
export const parseQuickTask = (input: string): string | null => {
  const m = /^(?:task|todo|add task|add)\s*:\s*(.+)$/i.exec(input.trim()) ?? /^(?:add task|todo)\s+(.+)$/i.exec(input.trim())
  const title = m?.[1].trim().replace(/\s+/g, ' ').slice(0, 200)
  return title || null
}
