import type { ChatSession } from './api'

interface ProjectGroup {
  key: string
  label: string
  path: string
  chats: ChatSession[]
}

function normalizePath(path?: string): string {
  return (path ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
}

export function projectGroups(chats: ChatSession[]): ProjectGroup[] {
  const groups = new Map<string, ProjectGroup>()
  const chatsByName = new Map(chats.map(chat => [chat.name, chat]))
  for (const chat of chats) {
    const projectOwner = chat.kind === 'subagent' && chat.parent_chat
      ? chatsByName.get(chat.parent_chat) ?? chat
      : chat
    const cwd = normalizePath(projectOwner.cwd)
    const root = normalizePath(projectOwner.workspace_root)
    const isWorkspace = !cwd || !root || cwd === root
    const key = isWorkspace ? '__workspace__' : cwd
    let group = groups.get(key)
    if (!group) {
      group = {
        key,
        label: isWorkspace
          ? 'Workspace'
          : (cwd.split('/').filter(Boolean).at(-1) ?? 'Workspace'),
        path: isWorkspace ? (root || 'Workspace') : cwd,
        chats: [],
      }
      groups.set(key, group)
    }
    group.chats.push(chat)
  }
  for (const group of groups.values()) group.chats = pinnedFirst(group.chats)
  return [...groups.values()]
}

/** Pinned chats first, most recently pinned first; each keeps its subagents
 *  right below it, and the rest keep their order. */
function pinnedFirst(chats: ChatSession[]): ChatSession[] {
  const families: ChatSession[][] = []
  for (const chat of chats) {
    if ((chat.depth ?? 0) > 0 && families.length > 0) families.at(-1)!.push(chat)
    else families.push([chat])
  }
  const pinnedAt = (family: ChatSession[]) => family[0].pinned_at_ms ?? 0
  return families
    .map((family, index) => ({ family, index }))
    .sort((a, b) => pinnedAt(b.family) - pinnedAt(a.family) || a.index - b.index)
    .flatMap(({ family }) => family)
}

