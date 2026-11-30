import { EffortSlider } from '../ui/effort-slider'
import { useModelAccent } from '#nebula/hooks/useModelAccent'
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Bot, Check, ChevronDown, ChevronsUpDown, Plus, Save, Wrench, X } from 'lucide-react'
import { MultiSelect } from '#nebula/components/ui/multi-select'
import { Popover, PopoverContent, PopoverTrigger } from '#nebula/components/ui/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '#nebula/components/ui/tooltip'
import { Button, IconButton } from '#nebula/components/ui/button'
import { ContentContainer, PageHeader } from '#nebula/components/ui/layout'
import { DocumentAdvanced, DocumentBody, DocumentEditor, DocumentIdentity, DocumentSection, DocumentSettingsGroupTitle, DocumentSettingsRow } from '#nebula/components/ui/document-editor'
import { SecurityModeSelect } from '#nebula/components/ui/security-mode-select'
import { WorkspaceCard } from '#nebula/components/ui/workspace-card'
import { capabilityMetadata, type CapabilityKind } from '../ui/capability-metadata'
import { ModelIdentity, ModelOption, SecurityModeIcon } from '../ui/runtime-metadata'
import { effortLabel, filterModels, MODEL_SEARCH_THRESHOLD, modelDisplayName, modelForSlug, shortModelName } from '../ui/runtime-metadata-utils'
import { ModelSearchEmpty, ModelSearchField } from '../ui/model-select'
import { Checkbox } from '../ui/form'
import { ChatPanel } from '#nebula/components/layout/ChatPanel'
import { fetchConfigurationDocument, fetchCapabilities, type AgentInfo, type CapabilityCatalog, type McpInfo, type ModelInfo, type ReasoningEffort, type ReasoningEffortChoice, type SecurityMode, saveAgent } from '#nebula/lib/api'
import { type ChatMessage, type PendingInput } from '#nebula/hooks/useChat'
import { cn } from '#nebula/lib/utils'

interface Props {
  onFork?: (message: ChatMessage) => Promise<void>
  onEdit?: (message: ChatMessage, content: string) => Promise<void>
  initialCreating?: boolean
  agents: AgentInfo[]
  mcps: McpInfo[]
  chatName: string | null
  messages: ChatMessage[]
  loading: boolean
  streaming: boolean
  pendingInput: PendingInput | null
  onSend: (text: string, files?: File[]) => void
  onAbort: () => void
  onRespond: (choice: number, always?: boolean) => void
  onRefreshAgents: () => Promise<void>
  reasoningEffort: ReasoningEffort
  reasoningEffortOverride: ReasoningEffort | null
  inheritedReasoningEffort: ReasoningEffort
  onSwitchReasoningEffort: (effort: ReasoningEffortChoice) => void
  models: ModelInfo[]
  model: string
  modelOverride: string | null
  inheritedModel: string
  onSwitchModel: (model: string | 'default') => void
}

const FALLBACK_TOOL_NAMES = [
  'bash', 'control_subagent', 'create_subagent', 'edit_file', 'list_files',
  'list_subagents', 'load_mcp', 'load_skill', 'read_file', 'search_files',
  'update_subagent', 'web_fetch', 'web_search', 'workspace_changes',
]

function formatName(name: string) {
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function toMarkdown(draft: AgentDraft) {
  const lines = ['---']
  if (draft.description.trim()) lines.push(`description: ${draft.description.trim().replace(/\n/g, ' ')}`)
  if (draft.model.trim()) lines.push(`model: ${draft.model.trim()}`)
  if (draft.reasoningEffort !== 'default') lines.push(`reasoning_effort: ${draft.reasoningEffort}`)
  if (draft.thinking) lines.push('thinking: true')
  if (draft.securityMode !== 'default') lines.push(`security_mode: ${draft.securityMode}`)
  if (draft.contextLimit.trim()) lines.push(`context_limit: ${draft.contextLimit.trim()}`)
  if (draft.autoSummarize) lines.push('auto_summarize: true')
  if (draft.temperature.trim()) lines.push(`temperature: ${draft.temperature.trim()}`)
  if (draft.maxTokens.trim()) lines.push(`max_tokens: ${draft.maxTokens.trim()}`)
  if (draft.mcps.length) {
    lines.push('mcp:')
    draft.mcps.forEach(name => lines.push(`  - ${name}`))
  }
  const addList = (key: string, values: string[], includeEmpty = false) => {
    if (!values.length) { if (includeEmpty) lines.push(`${key}: []`); return }
    lines.push(`${key}:`)
    values.forEach(value => lines.push(`  - ${value}`))
  }
  if (!draft.inheritSkills) addList('skills', draft.skills, true)
  addList('hooks', draft.hooks)
  addList('rules', draft.rules)
  addList('commands', draft.commands)
  const tools = Object.entries(draft.tools).filter(([, policy]) => policy)
  if (tools.length) {
    lines.push('tools:')
    tools.forEach(([name, policy]) => lines.push(`  ${name}: ${policy}`))
  }
  lines.push('---', '', draft.prompt.trim())
  return lines.join('\n') + '\n'
}

interface AgentDraft {
  name: string
  description: string
  prompt: string
  model: string
  reasoningEffort: string
  thinking: boolean
  mcps: string[]
  tools: Record<string, '' | 'allow' | 'ask'>
  skills: string[]
  hooks: string[]
  rules: string[]
  commands: string[]
  securityMode: SecurityMode
  contextLimit: string
  autoSummarize: boolean
  temperature: string
  maxTokens: string
  inheritSkills: boolean
}

function emptyDraft(): AgentDraft {
  return { name: '', description: '', prompt: '', model: '', reasoningEffort: 'default', thinking: false, mcps: [], tools: {}, skills: [], hooks: [], rules: [], commands: [], securityMode: 'default', contextLimit: '', autoSummarize: false, temperature: '', maxTokens: '', inheritSkills: false }
}

function draftFromAgent(agent: AgentInfo): AgentDraft {
  const defaultProfile = agent.name === 'Default' ? agent.profile : undefined
  const source: AgentInfo = agent.name === 'Default' && agent.profile
    ? { name: agent.name, ...agent.profile }
    : agent
  return {
    name: source.name,
    description: source.description ?? '',
    prompt: source.prompt ?? '',
    model: source.model ?? '',
    reasoningEffort: source.reasoning_effort ?? (source.thinking ? 'medium' : 'default'),
    thinking: source.thinking ?? false,
    mcps: [...(source.mcp ?? [])],
    tools: { ...(source.tools ?? {}) } as AgentDraft['tools'],
    skills: [...(defaultProfile && !Object.prototype.hasOwnProperty.call(defaultProfile, 'skills') ? (agent.skills ?? []) : (source.skills ?? []))],
    hooks: [...(source.hooks ?? [])],
    rules: [...(source.rules ?? [])],
    commands: [...(source.commands ?? [])],
    securityMode: source.security_mode ?? 'default',
    contextLimit: source.context_limit?.toString() ?? '',
    autoSummarize: source.auto_summarize ?? false,
    temperature: source.temperature?.toString() ?? '',
    maxTokens: source.max_tokens?.toString() ?? '',
    inheritSkills: Boolean(defaultProfile && !Object.prototype.hasOwnProperty.call(defaultProfile, 'skills')),
  }
}

export function AgentsView({
  initialCreating = false,
  agents, mcps, chatName, messages, loading, streaming, pendingInput,
  onSend, onAbort, onRespond, onRefreshAgents, reasoningEffort,
  onFork, onEdit,
  reasoningEffortOverride, inheritedReasoningEffort, onSwitchReasoningEffort,
  models, model, modelOverride, inheritedModel, onSwitchModel,
}: Props) {
  const [creating, setCreating] = useState(initialCreating)
  const [documentRevision, setDocumentRevision] = useState('missing')
  const editorRequest = useRef(0)
  const [editingName, setEditingName] = useState<string | null>(null)
  const [draft, setDraft] = useState<AgentDraft>(emptyDraft)
  const [originalDraft, setOriginalDraft] = useState<AgentDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const catalogScrollTop = useRef(0)
  const reduceMotion = useReducedMotion()
  const [capabilities, setCapabilities] = useState<CapabilityCatalog | null>(null)
  useEffect(() => { void fetchCapabilities().then(setCapabilities).catch(() => {}) }, [])

  const hasChanges = editingName !== null && originalDraft !== null
    ? JSON.stringify(draft) !== JSON.stringify(originalDraft)
    : true
  const availableToolNames = Array.from(new Set([
    ...FALLBACK_TOOL_NAMES,
    ...agents.flatMap(agent => Object.keys(agent.tools ?? {})),
    ...Object.keys(draft.tools),
  ])).sort()

  const update = <K extends keyof AgentDraft>(key: K, value: AgentDraft[K]) =>
    setDraft(prev => ({ ...prev, [key]: value }))

  const setTool = (name: string, policy: '' | 'allow' | 'ask') => {
    update('tools', { ...draft.tools, [name]: policy })
  }

  const showEditor = () => {
    catalogScrollTop.current = scrollRef.current?.scrollTop ?? 0
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0 }))
  }

  const closeEditor = () => {
    editorRequest.current++
    setDocumentRevision('missing')
    setCreating(false); setEditingName(null); setDraft(emptyDraft()); setOriginalDraft(null); setFeedback(null)
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: catalogScrollTop.current }))
  }

  const openAgent = async (agent: AgentInfo) => {
    const request = ++editorRequest.current
    try {
      const doc = await fetchConfigurationDocument('agents', agent.name)
      if (request !== editorRequest.current) return
      const source = doc.agent ? { ...doc.agent, name: agent.name,
        ...(agent.name === 'Default' ? { profile: doc.agent } : {}) } : agent
      const nextDraft = draftFromAgent(source)
      setDocumentRevision(doc.revision)
      showEditor(); setCreating(true); setEditingName(agent.name)
      setDraft(nextDraft); setOriginalDraft(nextDraft); setFeedback(null)
    } catch (error) {
      if (request === editorRequest.current) setFeedback(error instanceof Error ? error.message : 'Failed to load agent.')
    }
  }

  const submit = async () => {
    const name = editingName ?? draft.name.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-')
    if (!name || (!draft.prompt.trim() && name.toLowerCase() !== 'default')) {
      setFeedback('Add an agent name and instructions before saving.')
      return
    }
    setSaving(true)
    setFeedback(null)
    try {
      await saveAgent(name, toMarkdown({ ...draft, name }), documentRevision)
      await onRefreshAgents()
      setFeedback(`${editingName ? 'Saved changes to' : 'Saved'} ${formatName(name)}.`)
      setDraft(emptyDraft())
      setOriginalDraft(null)
      setCreating(false)
      setEditingName(null)
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to save agent.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <TooltipProvider delayDuration={350}>
    <div data-workspace-surface={creating ? 'page' : 'shader'} className={cn('relative flex flex-1 flex-col h-full w-full min-w-0 overflow-hidden', creating && 'bg-[var(--color-surface-page)]')}>
      <div className="relative flex flex-col h-full min-h-0">
      <div ref={scrollRef} className="caption-scroll-viewport h-full overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]">
        <div className="w-full flex justify-center">
        <ContentContainer asChild gutter="workspace" spacing="pageWithFooter" width="workspace">
        <motion.main
          key={creating ? `editor:${editingName ?? 'new'}` : 'catalog'}
          initial={reduceMotion ? false : { opacity: 0, y: 6, filter: 'blur(2px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <PageHeader
            title={creating ? `${editingName ? 'Edit' : 'Create'} Agent` : 'Agents'}
            description={creating ? 'Saved in this workspace. Organization publishing can be added without changing this format.' : 'Reusable configurations for focused sessions.'}
            withBackdrop={!creating}
            action={creating ? (
              <div className="flex items-center gap-2">
                <Button
                  onClick={submit}
                  variant="primary"
                  disabled={saving || (editingName !== null && !hasChanges)}
                  className="gap-1.5"
                >
                  {saving ? <span className="animate-pulse">Saving...</span> : <><Save size={13} /> {editingName ? 'Save changes' : 'Save agent'}</>}
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <IconButton
                      onClick={closeEditor}
                      label="Close agent builder"
                      variant="primary"
                    >
                      <X size={16} />
                    </IconButton>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Close & Discard changes</TooltipContent>
                </Tooltip>
              </div>
            ) : (
              <Button
                onClick={() => { editorRequest.current++; setDocumentRevision('missing'); showEditor(); setCreating(true); setEditingName(null); setDraft(emptyDraft()); setOriginalDraft(null); setFeedback(null) }}
                variant="primary"
                className="gap-1.5 pl-2"
              >
                <Plus size={14} /> New Agent
              </Button>
            )}
          />

          {creating ? (
            <AgentBuilder
              key={editingName ?? 'new-agent'}
              draft={draft}
              mcps={mcps}
              feedback={feedback}
              toolNames={availableToolNames}
              capabilities={capabilities}
              models={models}
              defaultModel={inheritedModel || model || models[0]?.slug || ''}
              inheritedReasoningEffort={inheritedReasoningEffort}
              onUpdate={update}
              onSetTool={setTool}
              editingName={editingName}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {agents.map((agent, index) => <AgentCard key={agent.name} agent={agent} models={models} index={index} reduceMotion={Boolean(reduceMotion)} onClick={() => { void openAgent(agent) }} />)}
              {agents.length === 0 && (
                <div className="col-span-full flex min-h-[170px] items-center justify-center rounded-[var(--radius-surface)] bg-black/20 p-10 text-center text-xs font-medium text-[var(--color-text-secondary)] backdrop-blur-md">
                  No agents are configured yet.
                </div>
              )}
            </div>
          )}
        </motion.main>
        </ContentContainer>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[42%] min-h-[280px] pointer-events-none z-20">
        <div className="h-full pointer-events-none">
          <ChatPanel
            onFork={onFork} onEdit={onEdit}
            chatName={chatName}
            messages={messages}
            loading={loading}
            streaming={streaming}
            pendingInput={pendingInput}
            session={null}
            agents={agents}
            pendingAgent="configurer"
            onSend={onSend}
            onAbort={onAbort}
            onRespond={onRespond}
            onSwitchAgent={() => {}}
            lockedAgent="configurer"
            reasoningEffort={reasoningEffort}
            reasoningEffortOverride={reasoningEffortOverride}
            inheritedReasoningEffort={inheritedReasoningEffort}
            onSwitchReasoningEffort={onSwitchReasoningEffort}
            models={models}
            model={model}
            modelOverride={modelOverride}
            inheritedModel={inheritedModel}
            onSwitchModel={onSwitchModel}
            compactEmpty
            inputPlaceholder="Describe to create a new agent"
          />
        </div>
      </div>
      </div>
    </div>
    </TooltipProvider>
  )
}

function AgentCard({ agent, models, onClick, index, reduceMotion }: { agent: AgentInfo; models: ModelInfo[]; onClick: () => void; index: number; reduceMotion: boolean }) {
  const isDefault = agent.name === 'Default'
  const toolCount = Object.keys(agent.tools ?? {}).length
  const capabilityCounts: Array<{ kind: CapabilityKind; count: number }> = [
    { kind: 'mcps', count: agent.mcp?.length ?? 0 },
    { kind: 'skills', count: agent.skills?.length ?? 0 },
    { kind: 'commands', count: agent.commands?.length ?? 0 },
    { kind: 'hooks', count: agent.hooks?.length ?? 0 },
    { kind: 'rules', count: agent.rules?.length ?? 0 },
  ]
  const modelInfo = modelForSlug(models, agent.model ?? '')
  const securityMode = agent.security_mode ?? 'default'
  return (
    <WorkspaceCard asChild>
      <motion.article
        initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.985, filter: 'blur(3px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={reduceMotion
          ? { duration: 0 }
          : { duration: 0.42, delay: Math.min(index, 8) * 0.045, ease: [0.22, 1, 0.36, 1] }}
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() }
        }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-white/[0.07]">
            <Bot size={15} className="text-white/60" />
          </div>
          <h2 className="text-[14px] font-semibold text-white/85 truncate">{formatName(agent.name)}</h2>
        </div>
        {isDefault && <span className="rounded-[var(--radius-pill)] bg-white/[0.08] px-2 py-0.5 text-[10px] text-white/45">Default</span>}
      </div>
      <p className="text-[12px] leading-relaxed text-white/48 mt-4 line-clamp-3 min-h-[54px]">
        {agent.description || 'No description provided.'}
      </p>
      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-[var(--color-text-muted)]">
        {agent.model && (
          <ModelIdentity
            model={agent.model}
            name={modelInfo?.display_name}
            provider={modelInfo?.provider}
            effort={agent.reasoning_effort}
            className="max-w-[13rem]"
          />
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              aria-label={`Security mode: ${securityModeLabel(securityMode)}`}
              className="inline-flex shrink-0 items-center"
            >
              <SecurityModeIcon mode={securityMode} size={13} />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top">Security: {securityModeLabel(securityMode)}</TooltipContent>
        </Tooltip>
        {toolCount > 0 && <InlineCapabilityCount kind="tools" count={toolCount} />}
        {capabilityCounts.map(({ kind, count }) => {
          if (count === 0) return null
          return <InlineCapabilityCount key={kind} kind={kind} count={count} />
        })}
      </div>
      </motion.article>
    </WorkspaceCard>
  )
}

function AgentBuilder({
  draft, mcps, capabilities, models, defaultModel, inheritedReasoningEffort, feedback, editingName, toolNames, onUpdate, onSetTool,
}: {
  draft: AgentDraft
  mcps: McpInfo[]
  capabilities: CapabilityCatalog | null
  models: ModelInfo[]
  defaultModel: string
  inheritedReasoningEffort: ReasoningEffort
  feedback: string | null
  editingName: string | null
  toolNames: string[]
  onUpdate: <K extends keyof AgentDraft>(key: K, value: AgentDraft[K]) => void
  onSetTool: (name: string, policy: '' | 'allow' | 'ask') => void
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const selectedModel = draft.model || defaultModel
  const selectedModelInfo = modelForSlug(models, selectedModel)
  const effortOptions = selectedModelInfo?.reasoning_efforts?.length
    ? selectedModelInfo.reasoning_efforts
    : FALLBACK_EFFORTS
  const McpIcon = capabilityMetadata.mcps.icon
  const SkillIcon = capabilityMetadata.skills.icon
  const HookIcon = capabilityMetadata.hooks.icon
  const RuleIcon = capabilityMetadata.rules.icon

  return (
    <DocumentEditor>
      <DocumentIdentity
        name={draft.name}
        description={draft.description}
        nameDisabled={Boolean(editingName)}
        onNameChange={value => onUpdate('name', value)}
        onDescriptionChange={value => onUpdate('description', value)}
      />

      <DocumentSettingsRow
        className="mb-5 border-t sm:grid-cols-[minmax(0,1fr)_20rem]"
        title="Runtime"
        description="Model and reasoning effort used by this agent."
      >
        <AgentRuntimeSelect
          model={draft.model}
          effort={draft.reasoningEffort}
          defaultModel={defaultModel}
          models={models}
          effortOptions={effortOptions}
          inheritedEffort={inheritedReasoningEffort}
          onModelChange={value => {
            onUpdate('model', value)
            const nextModel = value || defaultModel
            const nextEfforts = modelForSlug(models, nextModel)?.reasoning_efforts ?? FALLBACK_EFFORTS
            if (draft.reasoningEffort !== 'default' && !nextEfforts.includes(draft.reasoningEffort)) {
              onUpdate('reasoningEffort', 'default')
              onUpdate('thinking', false)
            }
          }}
          onEffortChange={value => {
            onUpdate('reasoningEffort', value)
            onUpdate('thinking', value !== 'default')
          }}
        />
      </DocumentSettingsRow>

      <DocumentSection title="Instructions">
        <DocumentBody value={draft.prompt} onChange={event => onUpdate('prompt', event.target.value)} placeholder="Describe the agent's role, goals, and boundaries." />
      </DocumentSection>

      <DocumentAdvanced>
        <DocumentSettingsGroupTitle>Access</DocumentSettingsGroupTitle>
        <DocumentSettingsRow title="Security mode" description="Control filesystem access and tool approvals.">
          <SecurityModeSelect mode={draft.securityMode} appearance="row" onChange={value => onUpdate('securityMode', value)} />
        </DocumentSettingsRow>

        <DocumentSettingsGroupTitle className="mt-7">Capabilities</DocumentSettingsGroupTitle>
        <DocumentSettingsRow title="MCP servers" description={mcps.length === 0 ? 'No connections configured in this workspace.' : 'External tools and data sources available to this agent.'}>
          <MultiSelect appearance="row" icon={<McpIcon size={14} />} options={mcps.map(mcp => ({ value: mcp.name, label: formatName(mcp.name), description: mcp.transport }))} value={draft.mcps} onChange={value => onUpdate('mcps', value)} placeholder="None" disabled={mcps.length === 0} />
        </DocumentSettingsRow>
        {editingName === 'Default' && <DocumentSettingsRow title="Skill inheritance" description="Automatically include every workspace skill.">
          <Checkbox appearance="field" className="w-full sm:w-52" checked={draft.inheritSkills} onChange={e => onUpdate('inheritSkills', e.target.checked)} label={draft.inheritSkills ? 'All workspace skills' : 'Selected skills only'} />
        </DocumentSettingsRow>}
        <DocumentSettingsRow title="Skills" description="Reusable knowledge and workflows.">
          <MultiSelect appearance="row" icon={<SkillIcon size={14} />} options={(capabilities?.skills ?? []).map(item => ({ value: item.name, label: formatName(item.name), description: item.description }))} value={draft.skills} onChange={value => onUpdate('skills', value)} placeholder="None" disabled={draft.inheritSkills} />
        </DocumentSettingsRow>
        <DocumentSettingsRow title="Hooks" description="Events that can start work automatically.">
          <MultiSelect appearance="row" icon={<HookIcon size={14} />} options={(capabilities?.hooks ?? []).map(item => ({ value: item.name, label: formatName(item.name), description: item.event }))} value={draft.hooks} onChange={value => onUpdate('hooks', value)} placeholder="None" />
        </DocumentSettingsRow>
        <DocumentSettingsRow title="Rules" description="Workspace rules applied to this agent.">
          <MultiSelect appearance="row" icon={<RuleIcon size={14} />} options={(capabilities?.rules ?? []).map(item => ({ value: item.name, label: formatName(item.name), description: 'Reusable workspace rule' }))} value={draft.rules} onChange={value => onUpdate('rules', value)} placeholder="None" />
        </DocumentSettingsRow>
        <DocumentSettingsRow title="Tools" description="Native actions exposed to the model.">
          <ToolPolicyPicker names={toolNames} tools={draft.tools} onSetTool={onSetTool} />
        </DocumentSettingsRow>

        <DocumentSettingsGroupTitle className="mt-7">Runtime</DocumentSettingsGroupTitle>
        <div>
        <button
          type="button"
          aria-expanded={advancedOpen}
          aria-controls="advanced-runtime-settings"
          onClick={() => setAdvancedOpen(open => !open)}
          className="group/runtime relative -mx-3 grid min-h-14 w-[calc(100%+1.5rem)] grid-cols-1 items-center gap-2 rounded-[var(--radius-surface)] px-3 py-2.5 text-left outline-none transition-colors after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-white/[0.07] after:transition-opacity hover:bg-[var(--color-surface-hover)] hover:after:opacity-0 focus-visible:[outline:var(--focus-ring-width)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-1 sm:grid-cols-[minmax(0,1fr)_13rem] sm:gap-5"
        >
          <span><span className="block text-[13px] font-medium text-[var(--color-text-primary)]">Runtime overrides</span><span className="mt-0.5 block text-[11px] text-[var(--color-text-subtle)]">Temperature, output limits, context, and summarization.</span></span>
          <span className="flex h-[var(--control-height-field)] w-full items-center justify-between gap-2 rounded-[var(--radius-control)] bg-transparent px-3 text-[12px] text-[var(--color-text-muted)]"><span>{draft.temperature || draft.maxTokens || draft.contextLimit || draft.autoSummarize ? 'Customized' : 'Using defaults'}</span><ChevronDown size={13} className={cn('text-[var(--color-text-disabled)] transition-transform duration-[var(--motion-duration-deliberate)] ease-[var(--motion-ease-emphasized)]', advancedOpen && 'rotate-180')} /></span>
        </button>
        <div
          id="advanced-runtime-settings"
          aria-hidden={!advancedOpen}
          inert={!advancedOpen}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-[var(--motion-duration-slow)] ease-[var(--motion-ease-emphasized)] motion-reduce:transition-none',
            advancedOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <div className="overflow-hidden">
            <div className="grid gap-4 border-b border-white/[0.07] px-1 py-5 lg:grid-cols-2">
              <Field label="Temperature"><input value={draft.temperature} onChange={e => onUpdate('temperature', e.target.value)} placeholder="Use model default" className={inputClass} /></Field>
              <Field label="Maximum output tokens"><input value={draft.maxTokens} onChange={e => onUpdate('maxTokens', e.target.value.replace(/\D/g, ''))} placeholder="Use configured default" className={inputClass} /></Field>
              <Field label="Context limit"><input value={draft.contextLimit} onChange={e => onUpdate('contextLimit', e.target.value.replace(/\D/g, ''))} placeholder="Use configured default" className={inputClass} /></Field>
              <Checkbox appearance="field" className="ui-border-control self-end !bg-[var(--color-surface-input)] hover:!bg-[var(--color-surface-input)]" checked={draft.autoSummarize} onChange={e => onUpdate('autoSummarize', e.target.checked)} label="Automatically summarize long sessions" />
            </div>
          </div>
        </div>
      </div>
      </DocumentAdvanced>

      {feedback && <p className="mt-5 text-[12px] text-[var(--color-status-danger)]">{feedback}</p>}
    </DocumentEditor>
  )
}

function ToolPolicyPicker({ names, tools, onSetTool }: { names: string[]; tools: AgentDraft['tools']; onSetTool: (name: string, policy: '' | 'allow' | 'ask') => void }) {
  const [open, setOpen] = useState(false)
  const selected = Object.values(tools).filter(Boolean).length
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><button type="button" className="flex h-[var(--control-height-field)] w-full items-center justify-between gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-field)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] outline-none transition-colors duration-[var(--motion-duration-fast)] hover:bg-[var(--color-surface-field-focus)] hover:text-[var(--color-text-primary)] focus-visible:[outline:var(--focus-ring-width)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-1 sm:w-52">
      <span className="flex min-w-0 items-center gap-2"><Wrench size={14} className="shrink-0 text-[var(--color-text-muted)]" /><span className="truncate">{selected ? `${selected} tools configured` : 'Configure tool access'}</span></span><ChevronsUpDown size={13} className="shrink-0 text-[var(--color-text-disabled)]" />
    </button></PopoverTrigger>
    <PopoverContent side="bottom" align="end" className="w-[360px] p-2">
      <div className="mb-2 flex items-center justify-between px-1"><div><p className="text-[12px] font-medium text-white/80">Native tools</p><p className="text-[10px] text-white/35">Unavailable tools are hidden from the model.</p></div><button onClick={() => names.forEach(name => onSetTool(name, ''))} className="pr-1 text-[10px] text-white/40 hover:text-white/70">Clear</button></div>
      <div className="model-selector-scrollbar max-h-72 space-y-1 overflow-y-auto pr-1">{names.map(name => <div key={name} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]"><span className="min-w-0 truncate text-[11px] text-white/60">{formatName(name)}</span><PolicySelect value={tools[name] ?? ''} onChange={policy => onSetTool(name, policy)} /></div>)}</div>
    </PopoverContent>
  </Popover>
}

function PolicySelect({ value, onChange }: { value: '' | 'allow' | 'ask'; onChange: (value: '' | 'allow' | 'ask') => void }) {
  const [open, setOpen] = useState(false)
  const options: Array<{ value: '' | 'allow' | 'ask'; label: string }> = [
    { value: '', label: 'Unavailable' },
    { value: 'allow', label: 'Allow' },
    { value: 'ask', label: 'Ask' },
  ]
  const selected = options.find(option => option.value === value) ?? options[0]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex h-7 min-w-[104px] items-center justify-between gap-2 rounded-lg border border-transparent bg-[var(--color-surface-input)] px-2.5 text-[11px] text-white/65 outline-none transition-colors hover:bg-[var(--color-surface-raised)] hover:text-white/90 focus-visible:[outline:var(--focus-ring-width)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-1"
        >
          <span>{selected.label}</span>
          <ChevronDown size={12} className={cn('text-white/35 transition-transform', open && 'rotate-180')} />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="w-32 p-1">
        <div role="listbox" aria-label="Tool policy">
          {options.map(option => (
            <button
              key={option.value || 'unavailable'}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => { onChange(option.value); setOpen(false) }}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[11px] text-white/65 hover:bg-white/[0.08] hover:text-white/90 transition-colors"
            >
              {option.label}
              <Check size={12} className={cn('text-white/80', option.value === value ? 'opacity-100' : 'opacity-0')} />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const FALLBACK_EFFORTS = ['low', 'medium', 'high', 'xhigh']

function AgentRuntimeSelect({ model, effort, defaultModel, models, effortOptions, inheritedEffort, onModelChange, onEffortChange }: {
  model: string
  effort: string
  defaultModel: string
  models: ModelInfo[]
  effortOptions: string[]
  inheritedEffort: ReasoningEffort
  onModelChange: (value: string) => void
  onEffortChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = model || defaultModel
  const selectedInfo = modelForSlug(models, selected)
  const accent = useModelAccent(selected, selectedInfo?.provider)
  const searchable = models.length > MODEL_SEARCH_THRESHOLD
  const activeQuery = searchable ? query : ''
  const showDefault = filterModels([modelForSlug(models, defaultModel) ?? { slug: defaultModel }], activeQuery).length > 0
  const otherModels = filterModels(models.filter(option => option.slug !== defaultModel), activeQuery)
  const defaultEffort = (effortOptions.includes(inheritedEffort) ? inheritedEffort : effortOptions[0]) ?? 'low'
  const effectiveEffort = effort === 'default' ? defaultEffort : effort
  return (
    <Popover open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery('') }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Model and reasoning: ${selected}, ${effortLabel(effort)}`}
          className="flex h-[var(--control-height-field)] w-full min-w-0 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-field)] px-3 text-left text-[12px] text-white/80 outline-none transition-colors hover:bg-[var(--color-surface-field-focus)] focus-visible:[outline:var(--focus-ring-width)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-1"
        >
          <ModelIdentity model={selected} name={selectedInfo?.display_name} provider={selectedInfo?.provider} effort={effectiveEffort} className="flex-1" />
          <ChevronsUpDown size={13} className="shrink-0 text-[var(--color-text-disabled)]" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" className="w-80 max-w-[calc(100vw-1rem)] p-0">
        <div className="px-3 pt-3">
          {searchable ? (
            <ModelSearchField
              value={query}
              onChange={setQuery}
              onSubmit={() => {
                if (showDefault) onModelChange('')
                else if (otherModels[0]) onModelChange(otherModels[0].slug)
              }}
            />
          ) : null}
          <div className="model-selector-scrollbar -mx-1.5 mt-1.5 max-h-52 overflow-y-auto">
            {showDefault ? (
              <ModelOption
                active={!model}
                model={defaultModel}
                provider={modelForSlug(models, defaultModel)?.provider}
                title={`Default · ${modelDisplayName(models, defaultModel)}`}
                onClick={() => onModelChange('')}
              />
            ) : null}
            {!showDefault && otherModels.length === 0 ? <ModelSearchEmpty /> : null}
            {otherModels.map(option => (
              <ModelOption
                key={option.slug}
                active={model === option.slug}
                model={option.slug}
                provider={option.provider}
                title={shortModelName(option.display_name || option.slug)}
                onClick={() => onModelChange(option.slug)}
              />
            ))}
          </div>
        </div>
        <div className="px-3 pb-3 pt-3">
          <p className="text-[12px] font-medium text-white/75">{effortLabel(effectiveEffort)}</p>
          <EffortSlider
            options={effortOptions}
            value={effectiveEffort}
            onChange={onEffortChange}
            label="Reasoning effort"
            valueText={effortLabel(effectiveEffort)}
            accent={accent}
            className="mt-2"
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}


function InlineCapabilityCount({ kind, count }: { kind: CapabilityKind | 'tools'; count: number }) {
  const metadata = capabilityMetadata[kind]
  const Icon = metadata.icon
  const label = `${count} ${count === 1 ? metadata.singular : metadata.plural}`
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span aria-label={label} className="inline-flex shrink-0 items-center gap-1">
          <Icon aria-hidden="true" size={12} />
          <span aria-hidden="true">{count}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

function securityModeLabel(mode: SecurityMode) {
  if (mode === 'sandbox') return 'Sandbox'
  if (mode === 'full') return 'Full access'
  return 'Default'
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-[10px] uppercase tracking-widest font-semibold text-white/35 mb-1.5">{label}</span>{children}</label>
}

const inputClass = 'ui-border-control h-[var(--control-height-field)] w-full rounded-[var(--radius-control)] bg-[var(--color-surface-input)] px-3 py-2 text-[12px] text-white/80 placeholder:text-[var(--color-text-disabled)] outline-none focus-visible:[outline:var(--focus-ring-width)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-1'
