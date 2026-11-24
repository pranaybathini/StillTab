/** Case-insensitive match on a widget's name or description; an empty query matches everything. */
export const matchesQuery = (query: string, title: string, description: string): boolean => {
  const q = query.trim().toLowerCase()
  return !q || title.toLowerCase().includes(q) || description.toLowerCase().includes(q)
}
