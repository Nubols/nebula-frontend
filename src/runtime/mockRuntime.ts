import type {
  AgentInfo,
  CapabilityCatalog,
  ChatSession,
  McpInfo,
  Message,
  ModelCatalog,
  RunStatusEvent,
  SSEEvent,
  SessionInfo,
} from '#nebula/lib/api'
import type {
  RuntimeReconnectOptions,
  RuntimeStreamOptions,
  RuntimeSubscription,
  RuntimeTransport,
} from '#nebula/runtime/transport'

const previewChat = 'preview-design-system'

export const mockRuntimePreviewModes = [
  'workspace',
  'session',
  'empty',
  'unavailable',
  'agents',
  'capabilities',
  'settings',
  'dialog',
  'events',
  'approval',
  'activity',
] as const

export type MockRuntimePreviewMode = typeof mockRuntimePreviewModes[number]

export interface MockRuntimePreview {
  transport: RuntimeTransport
  workspaceProps: {
    initialView?: 'sessions' | 'agents' | 'connections'
    initialChat?: string | null
    initialAgentBuilder?: boolean
    initialDeleteChat?: string | null
  }
}

export const mockRuntimePreviewViewports = {
  mobile: { width: 375, height: 812 },
  narrow: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 800 },
} as const

export const mockRuntimeBaselineScenarios = [
  { id: 'default-workspace', mode: 'workspace', viewport: 'desktop' },
  { id: 'populated-session', mode: 'session', viewport: 'desktop' },
  { id: 'empty-workspace', mode: 'empty', viewport: 'desktop' },
  { id: 'runtime-unavailable', mode: 'unavailable', viewport: 'desktop' },
  { id: 'agent-settings', mode: 'settings', viewport: 'desktop' },
  { id: 'delete-dialog', mode: 'dialog', viewport: 'desktop' },
  { id: 'chat-events', mode: 'events', viewport: 'desktop' },
  { id: 'tool-approval', mode: 'approval', viewport: 'desktop' },
  { id: 'tool-activity', mode: 'activity', viewport: 'desktop' },
  { id: 'narrow-workspace', mode: 'workspace', viewport: 'narrow' },
  { id: 'mobile-workspace', mode: 'workspace', viewport: 'mobile' },
] as const satisfies ReadonlyArray<{
  id: string
  mode: MockRuntimePreviewMode
  viewport: keyof typeof mockRuntimePreviewViewports
}>

export function isMockRuntimePreviewMode(value: string | null): value is MockRuntimePreviewMode {
  return value !== null && mockRuntimePreviewModes.includes(value as MockRuntimePreviewMode)
}

const chats: ChatSession[] = [
  {
    name: previewChat,
    display_name: 'Refine the design system',
    agent: 'Frontend',
    cwd: '/workspace/nebula-frontend',
    workspace_root: '/workspace',
    has_hooks: true,
  },
  {
    name: 'preview-runtime-api',
    display_name: 'Document the Runtime API',
    agent: 'Default',
    cwd: '/workspace/nebula-agent',
    workspace_root: '/workspace',
  },
]

const agents: AgentInfo[] = [
  {
    name: 'Frontend',
    description: 'Builds and reviews Nebula product interfaces.',
    model: 'gpt-5.2-codex',
    reasoning_effort: 'medium',
    security_mode: 'sandbox',
    skills: ['frontend-design'],
    mcp: ['github'],
    hooks: ['design-review'],
    tools: {
      read_file: 'allow', search_files: 'allow', list_files: 'allow', web_fetch: 'allow', web_search: 'allow',
      load_skill: 'allow', edit_file: 'ask', bash: 'ask', terminal: 'ask', create_subagent: 'deny',
    },
  },
  {
    name: 'Runtime',
    description: 'Works on the local C++ runtime and HTTP API.',
    model: 'gpt-5.2-codex',
    reasoning_effort: 'high',
  },
]

const mcps: McpInfo[] = [
  {
    name: 'github',
    description: 'Repository issues, pull requests, and source context.',
    transport: 'http',
    url: 'https://api.githubcopilot.com/mcp',
    excluded_by_default: false,
    loaded: true,
    tools: 12,
  },
]

const models: ModelCatalog = {
  default_model: 'gpt-5.2-codex',
  models: [
    { slug: 'gpt-5.2-codex', display_name: 'GPT-5.2 Codex', reasoning_efforts: ['low', 'medium', 'high', 'xhigh'] },
    { slug: 'gpt-5.1-codex-mini', display_name: 'GPT-5.1 Codex mini', reasoning_efforts: ['low', 'medium'] },
  ],
}

const capabilities: CapabilityCatalog = {
  mcps,
  skills: [
    {
      name: 'frontend-design',
      description: 'Product UI implementation and review guidance.',
      content: '# Frontend design',
      scope: 'workspace',
    },
  ],
  commands: [],
  hooks: [
    {
      name: 'design-review',
      event: 'webhook',
      prompt: 'Review the latest interface change.',
    },
  ],
  rules: [],
  tools: [
    { name: 'shell', description: 'Run commands in the operator workspace.' },
  ],
}

const session: SessionInfo = {
  chat: previewChat,
  agent: 'Frontend',
  model: models.default_model,
  reasoning_effort: 'medium',
  security_mode: 'default',
  workspace_root: '/workspace',
  cwd: '/workspace/nebula-frontend',
  mcp: ['github'],
  skills: ['frontend-design'],
}

const approvalRun = {
  id: 'preview-approval', chat: previewChat, parent: null, source: 'http',
  label: 'Run Bash', status: 'needs_input',
  input_prompt: 'Allow tool: Bash\n\nRun the test suite before editing these files?',
  input_options: ['Allow', 'Deny'], started_at_ms: 1_770_000_000_000,
  updated_at_ms: 1_770_000_001_000, cancellable: true,
} satisfies import('#nebula/lib/api').RunInfo

const messages: Message[] = [
  {
    role: 'user',
    content: 'Audit the workspace controls and propose the first production patch.',
    created_at_ms: 1_770_000_000_000,
  },
  {
    role: 'assistant',
    content: 'I mapped the duplicated controls and prepared a token-first migration order.',
    tool_calls: [
      {
        id: 'preview-tool-call',
        name: 'shell',
        args: { command: 'bun test' },
        result: { exit_code: 0, output: '42 pass\n0 fail' },
        display: {
          label: 'Run tests',
          primary: 'bun test',
          kind: 'command',
        },
      },
    ],
    created_at_ms: 1_770_000_002_000,
    completed_at_ms: 1_770_000_006_000,
  },
]

const eventMessages: Message[] = [
  { role: 'user', content: 'Review the new candidate and keep the conversation concise.' },
  { role: 'assistant', content: 'I reviewed the role requirements and the earlier candidate notes.' },
  { role: 'event', event: 'compaction', content: 'Text compacted' },
  {
    role: 'event', hook: 'gmail', source: 'New message from recruiting@company.test',
    content: 'A new application arrived. I am comparing it with the open frontend role.',
    tool_calls: [{
      id: 'preview-hook-tool', name: 'read_file', args: { path: 'applications/alex-morgan-cv.pdf' },
      result: { ok: true }, display: { label: 'Read file', primary: 'applications/alex-morgan-cv.pdf', kind: 'command' },
    }],
  },
]

let previewCall = 0
function call(name: string, args: Record<string, unknown>, result: Record<string, unknown> = { ok: true }) {
  return { id: `preview-call-${++previewCall}`, name, args, result }
}
const read = (path: string) => call('read_file', { path }, { content: '…' })
const search = (pattern: string) => call('search_files', { pattern }, { matches: [] })

// Each preview file's net change, served for one edit or a combined run.
const previewPatches: Record<string, string> = {
  'nebula-agent/include/tui/selector.hpp': `@@ -83,6 +83,7 @@ struct SettingRow {
     std::optional<long long> maximum;
     long long step = 1;
     std::string unit = "tokens";
+    std::vector<std::string> choices = {};
 };
 `,
  'nebula-agent/src/tui/selector.cc': `@@ -277,7 +277,7 @@ static LiveRenderFrame render_live_rows(
 // ---- Input reading ----
 
 enum class Key { Up, Down, Left, Right, Toggle, Enter, Escape, Cancel, Other };
-enum class LiveKey { Up, Down, Enter, Cancel, Stop, Hooks, Scope, Default, Refresh, Other };
+enum class LiveKey { Up, Down, Left, Right, Enter, Cancel, Stop, Hooks, Scope, Default, Refresh, Other };
 
 static int timed_byte(int fd, unsigned char& byte, int timeout_ms) {
     fd_set set;
@@ -805,7 +805,9 @@ std::vector<SettingRow> settings_select(
             const auto& setting = checked[i];
             row.title = setting.label;
-            if (setting.enabled && setting.show_value && setting.numeric) {
+            if (!setting.choices.empty())
+                row.status = "< " + setting.choices.at(static_cast<size_t>(setting.value)) + " >";
+            else if (setting.enabled && setting.show_value && setting.numeric) {
                 auto value = std::to_string(setting.value);
`,
  'nebula-agent/src/tui/commands.cc': `@@ -1095,7 +1095,7 @@ void register_builtin_commands() {
                       }});
 
-    register_command({"config", "Configure session limits and hooks",
+    register_command({"config", "Configure global defaults",
                       [](json& messages, const std::string& args, std::string& history_revision) {
@@ -1614,6 +1614,12 @@ void register_builtin_commands() {
                               std::string saved;
+                              const auto result = tui::live_select_rows(
+                                  "Effort (↕) [Enter select · Ctrl+D set default · Esc to exit]:",
+                                  [&] { return rows; }, 120, 0, false, {},
+                                  [&](int index, char action) {
+                                      if (action != 'd' || index <= 0) return;
+                                  });
                               if (!saved.empty())
`,
  'nebula-agent/src/hooks/hooks_runner.cc': `@@ -52,6 +52,9 @@ std::vector<std::string> hook_targets(
     std::vector<std::string> targets;
+    // /config can turn hooks off for every chat.
+    if (!load_config().value("hooks_enabled", true))
+        return targets;
 
     if (!hook_name.empty()) {
`,
}
const edit = (path: string) => {
  const id = `preview-change-${previewCall + 1}`
  return call('edit_file', { path, old_string: 'a', new_string: 'b' },
    { ok: true, change: { id, path, operation: 'modify', status: 'applied', patch: previewPatches[path] ?? '' } })
}
const changeIdPath = new Map<string, string>()
function rememberChanges(list: Message[]) {
  for (const message of list)
    for (const toolCall of message.tool_calls ?? []) {
      const change = (toolCall.result as { change?: { id: string; path: string } } | undefined)?.change
      if (change) changeIdPath.set(change.id, change.path)
    }
}

// A long agent turn and every kind of hook, for the grouped tool rows and hook rows.
const activityMessages: Message[] = [
  { role: 'user', content: 'Make /config global and let /effort set the default, like /models.' },
  {
    role: 'assistant',
    content: 'Let me look at how the pickers read keys and where `/config` saves its values.',
    tool_calls: [
      read('nebula-agent/src/tui/selector.cc'), read('nebula-agent/src/session/session.cc'), read('nebula-agent/src/tui/selector.cc'),
      search("enum class LiveKey|LiveKey read_|case 'C'|case 'D'"), search('dispatch_session_command|configure_session'),
      read('nebula-agent/src/runtime/configuration/configuration.cc'), search('dispatch_session_command|enum class SecurityMode'),
      read('nebula-agent/include/runtime/configuration/commands.hpp'),
      call('create_subagent', { name: 'global-config', task: 'Own the /config global settings.' }, { ok: true, chat: 'sub-global-config' }),
    ],
  },
  {
    role: 'assistant',
    content: 'The settings menu needs a row that cycles through choices for the security mode. Updating the selector first.',
    tool_calls: [
      read('nebula-agent/src/tui/commands.cc'), read('nebula-agent/src/tui/selector.cc'),
      edit('nebula-agent/include/tui/selector.hpp'),
      ...Array.from({ length: 8 }, () => edit('nebula-agent/src/tui/selector.cc')),
    ],
  },
  {
    role: 'assistant',
    content: 'Next, `/effort` gets the same Ctrl+D default as `/models`.',
    tool_calls: [
      search('valid_reasoning_effort|reasoning_efforts'), read('nebula-agent/src/remote/model_catalog.cc'),
      ...Array.from({ length: 4 }, () => edit('nebula-agent/src/tui/commands.cc')),
      call('bash', { cmd: 'make -j2 test' }, { exit_code: 0, output: 'suite 0' }),
    ],
  },
  {
    role: 'assistant',
    content: '`/config` now edits global defaults, including the security mode and **Hide thinking**, and Ctrl+D in `/effort` saves the default effort. The full suite passes.',
  },
  {
    role: 'event', event: 'subagent', ok: false, source: 'subagent:sub-global-config#1',
    content: "Subagent 'sub-global-config' reached terminal state 'failed'.\n\nTask:\nOwn `/config` global settings implementation and TUI /config menu (but not adjacent /effort,/models which I edit using independent tool spans), including tests for config. Coordinate via shared plan: save global `security` top-level; shared-defaults agent handles inheriting security and global settings in session/desktop; please handle old /config fields as global defaults too as requested, preserve configure_session API for explicit overrides.",
  },
  {
    role: 'event', event: 'terminal', ok: true, source: 'terminal:1',
    content: "Terminal 'bash-1' finished: exit 0 after 3m 2s, 181 lines of output.\nCommand: for i in $(seq 0 180); do echo $i; sleep 1; done\nLast lines:\n178\n179\n180",
  },
  { role: 'event', hook: 'nightly-tests', source: 'cron', content: 'Run the nightly test suite and report any failures.' },
  { role: 'event', hook: 'inbox', source: 'telegram', content: 'New Telegram message from Sam: can you check why the deploy failed?' },
  { role: 'event', hook: 'github-push', source: 'webhook:/webhook/github', content: 'A push to main arrived: 3 commits by Alex.' },
  {
    role: 'assistant',
    content: 'The push touched the hook runner, so I am checking how hooks are switched off.',
    tool_calls: [read('nebula-agent/docs/hooks.md'), search('hook_targets'), read('nebula-agent/src/hooks/hooks_runner.cc'), edit('nebula-agent/src/hooks/hooks_runner.cc')],
  },
]
rememberChanges(activityMessages)

// A live turn for the activity preview's Replay button: one tool call every
// two seconds, several of them edits to the same file, so the groups and
// the combined diff can be watched as they form.
function replayTurn(): (SSEEvent | { delay: number } | { save: Message[] })[] {
  const calls = [
    read('nebula-agent/src/tui/commands.cc'), read('nebula-agent/src/tui/commands.cc'),
    read('nebula-agent/src/tui/selector.cc'), read('nebula-agent/src/remote/model_catalog.cc'),
    search('register_command\\(\\{"effort"'),
    edit('nebula-agent/src/tui/commands.cc'), edit('nebula-agent/src/tui/commands.cc'),
    edit('nebula-agent/include/tui/selector.hpp'),
    call('bash', { cmd: 'make -j2 test' }, { exit_code: 0, output: 'suite 0' }),
  ]
  rememberChanges([{ role: 'assistant', content: '', tool_calls: calls }])
  const steps: (SSEEvent | { delay: number } | { save: Message[] })[] = [{ type: 'text', content: 'Replaying a turn: one tool call every two seconds.\n\n' }]
  for (const toolCall of calls) {
    steps.push({ delay: 2000 }, { type: 'tool_call', id: toolCall.id, name: toolCall.name, args: toolCall.args },
      { delay: 500 }, { type: 'tool_result', id: toolCall.id, name: toolCall.name, result: toolCall.result })
  }
  const closing = 'Both edits to `commands.cc` now read as one diff.'
  steps.push({ delay: 2000 }, { type: 'text', content: closing })
  // Like a runtime, the finished turn stays in the chat's history.
  steps.push({ save: [
    { role: 'user', content: 'Replay a live turn' },
    { role: 'assistant', content: 'Replaying a turn: one tool call every two seconds.', tool_calls: calls },
    { role: 'assistant', content: closing },
  ] })
  return steps
}

function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, init)
}

function normalizedPath(path: string): string {
  return new URL(path, 'https://preview.nebula.local').pathname
}

function createSubscription(run: () => void): RuntimeSubscription {
  let cancelled = false
  queueMicrotask(() => {
    if (!cancelled) run()
  })
  return { cancel: () => { cancelled = true } }
}

function sessionFor(chat: string): SessionInfo {
  return { ...session, chat }
}

/**
 * Deterministic, backend-free transport for development previews and visual tests.
 * It mounts the real RuntimeWorkspace; it is not a parallel demo application.
 */
export function createMockRuntimeTransport(mode: MockRuntimePreviewMode = 'workspace'): RuntimeTransport {
  const request = async (path: string, init?: RequestInit): Promise<Response> => {
    const route = normalizedPath(path)
    const method = init?.method?.toUpperCase() ?? 'GET'

    if (route === '/health' || route === '/health/ready') {
      return mode === 'unavailable'
        ? json({ ok: false }, { status: 503 })
        : json({ ok: true })
    }
    if (route === '/chats') return json({
      chats: mode === 'empty' ? [] : chats.map(chat =>
        mode === 'approval' && chat.name === previewChat
          ? { ...chat, run: approvalRun }
          : chat),
    })
    if (route === '/chats/search') {
      const params = new URL(path, 'https://preview.nebula.local').searchParams
      const query = (params.get('q') ?? '').toLowerCase().trim()
      const limit = Number(params.get('limit') ?? 20)
      const offset = Number(params.get('offset') ?? 0)
      const all = (mode === 'empty' ? [] : chats).map(chat => ({
        ...chat, project: 'Workspace', snippet: 'Reusable runtime UI design system.', updated_at_ms: 1700000000000,
      }))
      const found = all.filter(chat => query.split(/\s+/).every(term => `${chat.name} ${chat.display_name ?? ''} ${chat.project} ${chat.snippet}`.toLowerCase().includes(term)))
      return json({ chats: found.slice(offset, offset + limit), total: found.length, total_chats: all.length, limit, offset })
    }
    if (route === '/agents') return json({
      default: {
        name: 'Default',
        description: 'General-purpose local operator.',
        model: models.default_model,
        reasoning_effort: 'medium',
        is_default: true,
      },
      agents,
    })
    if (route === '/mcps') return json({ mcps })
    if (route === '/models') return json(models)
    if (route === '/commands') return json({ commands: [
      { name: 'help', description: 'Show available commands' },
      { name: 'compact', description: 'Summarize part of the chat into session memory' },
      { name: 'context', description: 'Show context window usage and settings' },
      { name: 'cwd', description: 'Show or set the session project directory' },
      { name: 'agent', description: 'Set the session agent' },
      { name: 'effort', description: 'Set the session reasoning effort' },
      { name: 'safe', description: 'Add a command pattern to the safe list' },
      { name: 'security', description: 'Set the session security mode' },
      { name: 'unsafe', description: 'Add a command pattern to the unsafe list' },
    ] })
    const entryMatch = route.match(/^\/configuration\/entries\/(hooks|mcps)\/([^/]+)$/)
    if (entryMatch && method === 'GET') {
      const name = decodeURIComponent(entryMatch[2])
      const value = capabilities[entryMatch[1] as 'hooks' | 'mcps'].find(item => item.name === name)
      return json({ value: value ?? {}, revision: value ? 'preview' : 'missing',
        exists: Boolean(value), source: 'preview', shared_revision: 'preview-shared' })
    }
    const documentMatch = route.match(/^\/configuration\/documents\/(agents|skills|rules|commands)\/([^/]+)$/)
    if (documentMatch && method === 'GET') {
      const kind = documentMatch[1]
      const name = decodeURIComponent(documentMatch[2])
      const agent = kind === 'agents' ? agents.find(item => item.name === name) : undefined
      const file = kind !== 'agents' ? capabilities[kind as 'skills' | 'rules' | 'commands'].find(item => item.name === name) : undefined
      return json({ content: file?.content ?? agent?.prompt ?? '', revision: agent || file ? 'preview' : 'missing',
        exists: Boolean(agent || file), source: 'preview',
        ...(agent ? { agent } : {}), ...(kind === 'skills' && file ? { skill: file } : {}) })
    }
    if (route === '/capabilities') return json(capabilities)

    if (route === '/changes/combined') {
      const file = changeIdPath.get(new URL(path, 'https://preview.nebula.local').searchParams.get('from') ?? '')
      return file ? json({ ok: true, path: file, patch: previewPatches[file] ?? '' }) : json({ error: 'change not found' }, { status: 404 })
    }
    const changeMatch = route.match(/^\/changes\/([^/]+)$/)
    if (changeMatch && changeIdPath.has(changeMatch[1])) {
      const file = changeIdPath.get(changeMatch[1])!
      return json({ ok: true, change: { id: changeMatch[1], path: file, operation: 'modify', status: 'applied', patch: previewPatches[file] ?? '' } })
    }

    const sessionMatch = route.match(/^\/chat\/([^/]+)\/session$/)
    if (sessionMatch) return json(sessionFor(decodeURIComponent(sessionMatch[1])))

    const chatMatch = route.match(/^\/chat\/([^/]+)$/)
    if (chatMatch && method === 'GET') {
      return json({
        messages: decodeURIComponent(chatMatch[1]) === previewChat
          ? (mode === 'events' ? eventMessages : mode === 'activity' ? activityMessages : messages)
          : [],
      })
    }

    if (route.startsWith('/chat/') && method !== 'GET') {
      const chat = decodeURIComponent(route.split('/')[2] ?? previewChat)
      return json(sessionFor(chat))
    }

    if (method === 'DELETE' || method === 'PUT' || method === 'POST') {
      return json({ ok: true })
    }

    return json({ error: `No preview fixture for ${method} ${route}` }, { status: 404 })
  }

  const stream = <T>(path: string, options: RuntimeStreamOptions<T>): RuntimeSubscription => {
    const route = normalizedPath(path)

    if (route.endsWith('/stream')) {
      return createSubscription(() => {
        if (options.completeStatuses?.includes(204)) options.onCompleteStatus?.(204)
        else options.onError(new Error('HTTP 204'))
      })
    }

    if (route.endsWith('/events')) {
      return createSubscription(() => {})
    }

    if (mode === 'activity') {
      const timers: ReturnType<typeof setTimeout>[] = []
      let at = 0
      for (const step of replayTurn()) {
        if ('delay' in step) { at += step.delay; continue }
        if ('save' in step) { timers.push(setTimeout(() => activityMessages.push(...step.save), at)); continue }
        timers.push(setTimeout(() => options.onEvent(step as T), at))
      }
      timers.push(setTimeout(() => options.onDone?.(), at + 50))
      return { cancel: () => timers.forEach(clearTimeout) }
    }

    return createSubscription(() => {
      const events: SSEEvent[] = [
        { type: 'text', content: 'Preview mode uses the real workspace with deterministic runtime data.' },
      ]
      events.forEach(event => options.onEvent(event as T))
      options.onDone?.()
    })
  }

  const reconnectingStream = <T>(
    path: string,
    options: RuntimeReconnectOptions<T>,
  ): RuntimeSubscription => {
    const route = normalizedPath(path)
    return createSubscription(() => {
      if (route === '/runs/events') {
        const snapshot: RunStatusEvent = {
          type: 'run_snapshot', runs: mode === 'approval' ? [approvalRun] : [],
        }
        options.onEvent(snapshot as T)
      }
    })
  }

  return { request, stream, reconnectingStream }
}

export function createMockRuntimePreview(mode: MockRuntimePreviewMode): MockRuntimePreview {
  return {
    transport: createMockRuntimeTransport(mode),
    workspaceProps: {
      initialView: mode === 'agents'
        ? 'agents'
        : mode === 'settings'
          ? 'agents'
          : mode === 'capabilities' ? 'connections' : 'sessions',
      initialChat: mode === 'session' || mode === 'events' || mode === 'approval' || mode === 'activity' ? previewChat : null,
      initialAgentBuilder: mode === 'settings',
      initialDeleteChat: mode === 'dialog' ? previewChat : null,
    },
  }
}

export const mockRuntimePreviewChat = previewChat
