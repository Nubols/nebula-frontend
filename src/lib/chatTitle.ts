/** Matches nebula-agent's display_chat_title; never invent capitalization. */
export function displayChatTitle(name: string): string {
  const legacySlug = !/[_%A-Z ]/.test(name)
  const spaced = name.replace(/_/g, ' ')
  const decoded = spaced.replace(/(?:%(?!0[0-9a-f]|1[0-9a-f]|7f)[0-9a-f]{2})+/gi, escaped => {
    try { return decodeURIComponent(escaped) }
    catch { return escaped.replace(/%([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))) }
  })
  return legacySlug ? decoded.replace(/-/g, ' ') : decoded
}
