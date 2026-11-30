import { ConfigurationSnapshot, UsageSnapshot } from './RuntimeCommandSnapshot'
import { cn } from '#nebula/lib/utils'
import { type ChatMessage, type ContentBlock } from '#nebula/hooks/useChat'
import { ToolCallCard } from '#nebula/components/chat/ToolCallCard'
import { TurnChangeSummary } from '#nebula/components/chat/TurnChangeSummary'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '#nebula/components/ui/tooltip'
import type { WorkspaceChange } from '#nebula/lib/api'
import { Loader2, Copy, Check, Activity, ChevronDown, ChevronRight, ThumbsUp, ThumbsDown, Minimize2 } from 'lucide-react'
import { Children, isValidElement, memo, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { TOOL_ENTRANCE } from '#nebula/lib/toolMotion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { CodeBlock as SharedCodeBlock } from '#nebula/components/ui/code-block'
import { UserMessageContent, UserMessageEditor } from './UserMessageContent'
import { Split, Pencil } from 'lucide-react'
import { openExternalLink } from '#nebula/lib/externalLink'

interface MessageBubbleProps {
  chatName?: string
  cwd?: string
  canEdit?: boolean
  onFork?: (message: ChatMessage) => Promise<void>
  onEdit?: (message: ChatMessage, content: string) => Promise<void>
  message: ChatMessage
  isLatestAssistant?: boolean
  turnChanges?: WorkspaceChange[]
  onOpenReviewChange?: (changeId: string) => void
}

export const MessageBubble = memo(function MessageBubble({ message, chatName, cwd = '.', canEdit = false, onFork, onEdit, isLatestAssistant = false, turnChanges, onOpenReviewChange }: MessageBubbleProps) {
  const reduceMotion = useReducedMotion()
  const [editing, setEditing] = useState(false)
  if (message.event === 'compaction') return <CompactionDivider loading={message.streaming} />
  if (message.event === 'terminal' || message.event === 'subagent') {
    const notice = message.blocks.find(block => block.type === 'notice')
    return notice ? <NoticeRow notice={notice} /> : null
  }
  if (message.role === 'command') return <CommandBubble message={message} />
  if (message.role === 'event') return <EventBubble message={message} />
  const isUser = message.role === 'user'
  const copyContent = message.blocks
    .filter((block): block is Extract<ContentBlock, { type: 'text' }> => block.type === 'text')
    .map(block => block.content)
    .join('\n\n')

  return (
    <div className={cn('flex w-full min-w-0 max-w-full gap-3', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn(
        'group/message relative flex flex-col gap-2',
        copyContent && !message.streaming && 'pb-7 -mb-7',
        isUser ? (editing ? 'items-end w-[min(42rem,82%)]' : 'items-end max-w-[82%]') : 'items-start flex-1 min-w-0',
      )}>
        {isUser ? (
          editing && onEdit ? <UserMessageEditor chat={chatName} content={copyContent} cwd={cwd} allowed={canEdit} onCancel={() => setEditing(false)} onSubmit={content => onEdit(message, content)} />
            : <UserMessageContent chat={chatName} content={copyContent} />
        ) : (
          // Assistant: render blocks in order
          <div className="flex w-full min-w-0 max-w-full flex-col gap-2 text-sm leading-7 text-white/80">
            <AnimatePresence initial={!reduceMotion}>
              {message.blocks.map((block, i) => (
                <motion.div
                  key={i}
                  data-tool-entry={block.type === 'tool_call' ? '' : undefined}
                  initial={reduceMotion ? false : { opacity: 0, filter: block.type === 'tool_call' ? `blur(${TOOL_ENTRANCE.blur}px)` : 'blur(0px)' }}
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  transition={{ duration: reduceMotion ? 0 : block.type === 'tool_call' ? TOOL_ENTRANCE.duration : 0.25, ease: 'easeOut' }}
                  className={cn(
                    'min-w-0 max-w-full',
                    block.type === 'tool_call' && message.blocks[i - 1]?.type === 'tool_call' && '-mt-2',
                  )}
                >
                  <Block block={block} streaming={message.streaming && i === message.blocks.length - 1} />
                </motion.div>
              ))}
            </AnimatePresence>
            {message.streaming && message.blocks.length === 0 && <BlinkCursor />}
          </div>
        )}
        {!isUser && turnChanges && (
          <TurnChangeSummary changes={turnChanges} onOpenChange={onOpenReviewChange} />
        )}
        {!editing && copyContent && !message.streaming && (
          <MessageActions
            content={copyContent}
            isUser={isUser}
            alwaysVisible={!isUser && isLatestAssistant}
            createdAtMs={message.createdAtMs}
            onFork={!isUser && onFork && !message.streaming && message.historyEndIndex !== undefined ? () => onFork(message) : undefined}
            showFork={!isUser && !message.streaming}
            onEdit={isUser && canEdit && onEdit ? () => setEditing(true) : undefined}
          />
        )}
      </div>

    </div>
  )
}, (previous, next) => previous.message === next.message
  && previous.chatName === next.chatName && previous.cwd === next.cwd && previous.canEdit === next.canEdit
  && previous.onFork === next.onFork && previous.onEdit === next.onEdit
  && previous.isLatestAssistant === next.isLatestAssistant
  && previous.onOpenReviewChange === next.onOpenReviewChange
  && sameTurnChanges(previous.turnChanges, next.turnChanges))

function sameTurnChanges(previous?: WorkspaceChange[], next?: WorkspaceChange[]): boolean {
  if (previous === next) return true
  if (!previous || !next || previous.length !== next.length) return false
  return previous.every((change, index) => change === next[index])
}

const messageActionLayout = 'flex h-[23px] w-[23px] items-center justify-center rounded-lg leading-none transition-colors duration-150 focus-visible:outline-none'
const messageActionColors = 'text-white/35 hover:bg-white/[0.06] hover:text-white/70 focus-visible:bg-white/[0.06] focus-visible:text-white/70'

function MessageActions({
  content,
  isUser,
  alwaysVisible,
  createdAtMs,
  onFork,
  showFork,
  onEdit,
}: {
  content: string
  isUser: boolean
  alwaysVisible: boolean
  createdAtMs?: number
  onFork?: () => Promise<void>
  showFork: boolean
  onEdit?: () => void
}) {
  const [feedback, setFeedback] = useState<'good' | 'bad' | null>(null)
  const [forking, setForking] = useState(false)
  const [error, setError] = useState('')

  const toggleFeedback = (next: 'good' | 'bad') => {
    setFeedback(current => current === next ? null : next)
  }

  return (
    <TooltipProvider delayDuration={250} disableHoverableContent>
      <div
        className={cn(
          'absolute bottom-0 flex items-center gap-0.5',
          isUser ? 'right-0' : '-left-[5px]',
        )}
      >
        {isUser && <MessageTimestamp createdAtMs={createdAtMs} />}
        <div
          className={cn(
            'flex items-center gap-0.5 transition-opacity duration-150 ease-out',
            alwaysVisible
              ? 'message-actions-latest opacity-100'
              : 'opacity-0 group-hover/message:opacity-100',
          )}
        >
          {content && <MessageCopyButton content={content} />}
          {onEdit && <Tooltip><TooltipTrigger asChild><button type="button" aria-label="Edit message" onClick={onEdit} className={cn(messageActionLayout, messageActionColors)}><Pencil size={13} /></button></TooltipTrigger><TooltipContent>Edit message</TooltipContent></Tooltip>}
          {!isUser && (
            <>
              {/* TODO: Wire assistant feedback to the backend once feedback persistence is available. */}
              <FeedbackButton
                label="Good response"
                selected={feedback === 'good'}
                selectedColor="green"
                onClick={() => toggleFeedback('good')}
              >
                <ThumbsUp size={13} className="block shrink-0" />
              </FeedbackButton>
              <FeedbackButton
                label="Bad response"
                selected={feedback === 'bad'}
                selectedColor="red"
                onClick={() => toggleFeedback('bad')}
              >
                <ThumbsDown size={13} className="block shrink-0" />
              </FeedbackButton>
            </>
          )}
          {showFork && <Tooltip><TooltipTrigger asChild><button type="button" aria-label="Fork chat from this message" disabled={!onFork || forking} className={cn(messageActionLayout, messageActionColors, 'disabled:opacity-40')} onClick={() => {
            if (!onFork) return
            setForking(true); setError('')
            void onFork().catch(reason => setError(reason instanceof Error ? reason.message : String(reason))).finally(() => setForking(false))
          }}>{forking ? <Loader2 size={13} className="animate-spin" /> : <Split size={13} className="rotate-90" />}</button></TooltipTrigger><TooltipContent>Fork chat from this message</TooltipContent></Tooltip>}
        </div>
        {!isUser && <MessageTimestamp createdAtMs={createdAtMs} />}
        {error && <span role="alert" className="ml-2 text-xs text-[var(--color-status-danger)]">{error}</span>}
      </div>
    </TooltipProvider>
  )
}

function formatMessageTime(createdAtMs: number): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date(createdAtMs))
    .replace(/\sAM$/, ' a.m.')
    .replace(/\sPM$/, ' p.m.')
}

function MessageTimestamp({ createdAtMs }: { createdAtMs?: number }) {
  if (!createdAtMs) return null
  const label = formatMessageTime(createdAtMs)
  return (
    <time
      dateTime={new Date(createdAtMs).toISOString()}
      className="ml-1 mr-1 whitespace-nowrap text-[13px] leading-none text-white/30 opacity-0 transition-opacity duration-150 ease-out group-hover/message:opacity-100"
    >
      {label}
    </time>
  )
}

function MessageCopyButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={copied ? 'Copied' : 'Copy message'}
          className={cn(messageActionLayout, messageActionColors)}
        >
          {copied
            ? <Check size={13} className="block shrink-0 text-[var(--color-status-success)]" />
            : <Copy size={13} className="block shrink-0" />
          }
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{copied ? 'Copied' : 'Copy message'}</TooltipContent>
    </Tooltip>
  )
}

function FeedbackButton({
  label,
  selected,
  selectedColor,
  onClick,
  children,
}: {
  label: string
  selected: boolean
  selectedColor: 'green' | 'red'
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={selected}
          onClick={onClick}
          className={cn(
            messageActionLayout,
            selected
              ? selectedColor === 'green'
                ? 'text-[var(--color-status-success)] hover:bg-[var(--color-status-success-surface)] focus-visible:bg-[var(--color-status-success-surface)]'
                : 'text-[var(--color-status-danger)] hover:bg-[var(--color-status-danger-surface-muted)] focus-visible:bg-[var(--color-status-danger-surface-muted)]'
              : messageActionColors,
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

// ── Event bubble (hook-triggered turns) ──────────────────────────────────────

function EventBubble({ message }: { message: ChatMessage }) {
  const reduceMotion = useReducedMotion()
  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 items-center gap-2 py-1">
          <Activity size={13} className="shrink-0 text-white/50" />
          <span className="text-[12px] font-medium text-white/70">{message.hook || 'Hook'}</span>
          {message.trigger && (
            <span className="truncate text-[11px] text-white/45">· {message.trigger}</span>
          )}
          {message.queued
            ? <span className="text-[11px] text-white/40">Queued</span>
            : message.streaming && <Loader2 size={9} className="text-white/30 animate-spin" />}
        </div>
        <div className="flex-1 h-px bg-white/[0.06]" />
      </div>

      {(message.blocks.length > 0 || message.streaming) && (
        // What the hook told the agent, in gray; the reply follows as a normal message.
        <div data-hook-input className="flex min-w-0 max-w-full flex-col gap-2 border-l border-white/[0.06] pl-4 text-[13px] leading-6 text-[var(--color-text-muted)]">
          <AnimatePresence initial={!reduceMotion}>
            {message.blocks.map((block, i) => (
              <motion.div
                key={i}
                data-tool-entry={block.type === 'tool_call' ? '' : undefined}
                initial={reduceMotion ? false : { opacity: 0, filter: block.type === 'tool_call' ? `blur(${TOOL_ENTRANCE.blur}px)` : 'blur(0px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                transition={{ duration: reduceMotion ? 0 : block.type === 'tool_call' ? TOOL_ENTRANCE.duration : 0.25, ease: 'easeOut' }}
                className={cn(
                  'min-w-0 max-w-full',
                  block.type === 'tool_call' && message.blocks[i - 1]?.type === 'tool_call' && '-mt-2',
                )}
              >
                <Block block={block} />
                </motion.div>
              ))}
            </AnimatePresence>
            {message.streaming && !message.queued && message.blocks.length === 0 && <BlinkCursor />}
            {message.stopped && (
              <span className="text-[11px] text-white/35 italic">Stopped — partial response saved</span>
            )}
          </div>
      )}
    </div>
  )
}

// ── Block dispatcher ──────────────────────────────────────────────────────────

function Block({ block, streaming = false }: { block: ContentBlock; streaming?: boolean }) {
  switch (block.type) {
    case 'text':     return <TextBlock content={block.content.trim()} streaming={streaming} />
    case 'thinking': return <ThinkingBlock content={block.content.trim()} streaming={streaming} />
    case 'tool_call': return <ToolCallCard toolCall={block} />
    case 'compaction': return <CompactionDivider />
    case 'notice': return <NoticeRow notice={block} />
  }
}

/**
 * A background terminal or a subagent finished. It is a hook like any other:
 * the hook header with its headline, then in gray what Nebula told the agent.
 * The agent's reply follows as a normal message.
 */
function NoticeRow({ notice }: { notice: Extract<ContentBlock, { type: 'notice' }> }) {
  const newline = notice.content.indexOf('\n')
  const headline = newline < 0 ? notice.content : notice.content.slice(0, newline)
  const input = newline < 0 ? '' : notice.content.slice(newline).trim()
  return (
    <div className="flex w-full min-w-0 flex-col gap-2" role="status" title={notice.content}>
      <div className="flex min-w-0 items-center gap-2 py-1">
        <Activity size={13} className={cn('shrink-0', notice.ok ? 'text-white/50' : 'text-[var(--color-status-danger)]')} />
        <span className="min-w-0 truncate text-[12px] font-medium text-white/70">{headline}</span>
        <div className="h-px flex-1 bg-white/[0.06]" />
      </div>
      {input && (
        <pre data-notice-input className="line-clamp-5 whitespace-pre-wrap break-words border-l border-white/[0.06] pl-4 font-sans text-[13px] leading-6 text-[var(--color-text-muted)]">
          {input}
        </pre>
      )}
    </div>
  )
}

function CompactionDivider({ loading = false }: { loading?: boolean }) {
  return (
    <div className="flex w-full items-center gap-3 py-2" role="separator" aria-label={loading ? 'Compacting context' : 'Context compacted'}>
      <div className="h-px flex-1 bg-white/[0.07]" />
      <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-white/35">
        {loading ? <span className="run-spinner" aria-hidden="true" /> : <Minimize2 size={12} aria-hidden="true" />}
        <span>{loading ? 'Compacting context...' : 'Context compacted'}</span>
      </div>
      <div className="h-px flex-1 bg-white/[0.07]" />
    </div>
  )
}

const commandHeadings: Record<string, string> = {
  agent: 'Session agent',
  compact: 'Context compaction',
  cwd: 'Project directory',
  effort: 'Reasoning effort',
  safe: 'Safe list',
  security: 'Security mode',
  unsafe: 'Unsafe list',
}

function commandHeading(command: string | undefined) {
  if (!command) return 'Command result'
  return commandHeadings[command] ?? command.replace(/[-_]/g, ' ').replace(/^./, letter => letter.toUpperCase())
}

function CommandBubble({ message }: { message: ChatMessage }) {
  const result = message.commandResult
  if (!result) return null
  const data = result.data
  const value = (key: string) => String(data[key] ?? '')
  const count = (key: string) => typeof data[key] === 'number' ? data[key] as number : 0
  const commands = Array.isArray(data.commands) ? data.commands as { name: string; description: string }[] : []
  const usage = data.cumulative_usage && typeof data.cumulative_usage === 'object'
    ? data.cumulative_usage as Record<string, unknown> : {}
  const compact = data.compaction && typeof data.compaction === 'object'
    ? data.compaction as Record<string, unknown> : {}
  const tokenCount = (key: string) => typeof usage[key] === 'number' ? (usage[key] as number).toLocaleString() : '0'
  const percent = count('limit') > 0 ? Math.min(100, Math.round(count('used') / count('limit') * 100)) : 0
  const autoCompactThreshold = data.auto_summarize && count('auto_compact_threshold') > 0
    ? count('auto_compact_threshold') : null
  const thresholdPercent = autoCompactThreshold !== null && count('limit') > 0
    ? Math.min(100, autoCompactThreshold / count('limit') * 100) : null
  return (
    <section className="mt-1 mb-1 w-full overflow-hidden rounded-xl bg-[var(--color-surface-panel)] text-xs" aria-label={`/${message.command ?? 'command'} result`}>
      <header className="flex min-h-9 items-center justify-between gap-3 px-3 py-1">
        <span className="text-[11px] leading-6 font-mono text-white/40 select-none">
          {result.format === 'context' ? 'Context' : result.format === 'help' ? 'Commands' : commandHeading(message.command)}
        </span>
      </header>
      {result.format === 'context' ? (
        <div className="space-y-2 px-3 pb-3 text-[var(--color-text-secondary)]">
          <div className="flex items-center justify-between gap-3"><span>Using {count('used').toLocaleString()} of {count('limit').toLocaleString()} {value('unit')}</span><span className="shrink-0 text-[var(--color-text-subtle)]">{percent}%{data.estimated ? ' estimated' : ''}</span></div>
          <div role="meter" aria-label="Context usage" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${count('used').toLocaleString()} of ${count('limit').toLocaleString()} tokens${autoCompactThreshold !== null ? `; auto-compact at ${autoCompactThreshold.toLocaleString()} tokens` : ''}`} className="relative h-1.5 rounded-full bg-[var(--color-surface-hover)]">
            <div className="h-full rounded-full bg-[var(--color-text-secondary)]" style={{ width: `${percent}%` }} />
            {thresholdPercent !== null && <span aria-hidden="true" className="absolute -top-0.5 h-2.5 w-0.5 -translate-x-1/2 rounded-full bg-[var(--color-status-warning)]" style={{ left: `${thresholdPercent}%` }} />}
          </div>
          {autoCompactThreshold !== null && <div className="text-[var(--color-status-warning)]">Auto-compact at {autoCompactThreshold.toLocaleString()} tokens</div>}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[var(--color-text-subtle)]"><span>{count('messages')} messages</span><span>{count('tool_calls')} tool calls</span><span>Auto-compact {data.auto_summarize ? 'on' : 'off'}</span></div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[var(--color-text-subtle)]">
            <span>Memory covers {typeof data.sent_messages === 'number' ? data.sent_messages.toLocaleString() : count('messages').toLocaleString()} messages</span>
            {typeof compact.start === 'number' && <span>Compacted messages {compact.start}–{String(compact.end ?? '')}</span>}
          </div>
          {typeof usage.requests === 'number' && usage.requests > 0 && <div className="space-y-1 text-[var(--color-text-subtle)]">
            <div>{tokenCount('total_tokens')} tokens across {usage.requests.toLocaleString()} requests</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1"><span>Input {tokenCount('prompt_tokens')}</span><span>Cached {tokenCount('cached_tokens')} (included in input)</span><span>Output {tokenCount('completion_tokens')}</span></div>
          </div>}
        </div>
      ) : result.format === 'usage' ? <UsageSnapshot data={data} />
      : result.format === 'config' ? <ConfigurationSnapshot data={data} />
      : result.format === 'help' ? (
        <div className="px-3 pb-2">{commands.map(command => <div key={command.name} className="flex min-w-0 gap-3 py-1 leading-5 text-[var(--color-text-secondary)]"><code className="w-20 shrink-0 text-[var(--color-text-primary)]">/{command.name}</code><span className="min-w-0">{command.description}</span></div>)}</div>
      ) : <div className="whitespace-pre-wrap break-words px-3 pb-3 leading-5 text-[var(--color-text-secondary)]">{result.content.trim()}</div>}
    </section>
  )
}

// ── Text block ────────────────────────────────────────────────────────────────

const mdComponents: React.ComponentProps<typeof ReactMarkdown>['components'] = {
  p:      ({ children }) => <p className="mb-3 break-words [overflow-wrap:anywhere] last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-white/95">{children}</strong>,
  em:     ({ children }) => <em className="italic text-white/80">{children}</em>,
  h1:     ({ children }) => <h1 className="text-xl font-bold text-white/95 mt-5 mb-2">{children}</h1>,
  h2:     ({ children }) => <h2 className="text-lg font-semibold text-white/95 mt-4 mb-2">{children}</h2>,
  h3:     ({ children }) => <h3 className="text-base font-semibold text-white/90 mt-3 mb-1.5">{children}</h3>,
  ul:     ({ children }) => <ul className="list-disc list-outside pl-5 mb-3 space-y-1">{children}</ul>,
  ol:     ({ children }) => <ol className="list-decimal list-outside pl-5 mb-3 space-y-1">{children}</ol>,
  li:     ({ children }) => <li className="text-white/80">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 min-w-0 max-w-full border-l-2 border-white/20 pl-4 text-white/60 italic">{children}</blockquote>
  ),
  code: ({ children }) => (
    <code className="max-w-full break-all rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[12px] text-white/85">
      {children}
    </code>
  ),
  pre: ({ children }) => {
    const child = Children.toArray(children)[0]
    if (isValidElement<{ className?: string; children?: React.ReactNode }>(child)) {
      const match = /(?:^|\s)language-([^\s]+)/.exec(child.props.className ?? '')
      return (
        <CodeBlock
          language={match?.[1] ?? 'text'}
          code={String(child.props.children ?? '').replace(/\n$/, '')}
        />
      )
    }
    return <pre className="max-w-full overflow-x-auto">{children}</pre>
  },
  hr:  () => <hr className="border-white/[0.08] my-4" />,
  a:   ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" onClick={event => openExternalLink(event, message => console.error(message))} className="text-white/75 underline underline-offset-2 hover:text-white/95 transition-colors">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="my-3 w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-white/[0.08] bg-white/[0.015]">
      <table className="w-max min-w-full border-separate border-spacing-0 text-[13px] [&_tbody_tr:last-child_td]:border-b-0">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="max-w-[min(70vw,32rem)] border-b border-r border-white/[0.08] bg-white/[0.05] px-3 py-2 text-left font-semibold text-white/85 break-words [overflow-wrap:anywhere] last:border-r-0">{children}</th>
  ),
  td: ({ children }) => (
    <td className="max-w-[min(70vw,32rem)] border-b border-r border-white/[0.08] px-3 py-2 text-white/70 break-words [overflow-wrap:anywhere] last:border-r-0">{children}</td>
  ),
}

function TextBlock({ content, streaming }: { content: string; streaming: boolean }) {
  const [visibleContent, setVisibleContent] = useState(content)
  const latestContent = useRef(content)
  const timer = useRef<number | null>(null)

  if (!streaming && visibleContent !== content) setVisibleContent(content)

  useEffect(() => {
    latestContent.current = content
    if (!streaming) {
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = null
    } else if (timer.current === null) {
      timer.current = window.setTimeout(() => {
        timer.current = null
        setVisibleContent(latestContent.current)
      }, 50)
    }
  }, [content, streaming])
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
  }, [])

  return <MarkdownContent content={streaming ? visibleContent : content} />
}

const MarkdownContent = memo(function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="min-w-0 max-w-full overflow-x-hidden">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
        {content}
      </ReactMarkdown>
    </div>
  )
})

// ── Thinking block ────────────────────────────────────────────────────────────

function ThinkingBlock({ content, streaming }: { content: string; streaming: boolean }) {
  const [open, setOpen] = useState(false)
  const { header, details } = splitThinkingContent(content)
  if (!details) {
    return <div className={cn('py-0.5 text-sm leading-7 text-white/45', streaming && 'tool-activity-running')}>{header}</div>
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="group/thinking inline-flex max-w-full items-center gap-1.5 py-0.5 text-left text-sm leading-7 text-white/45 transition-colors hover:text-white/65 select-none"
      >
        <span className={cn('min-w-0 truncate', streaming && 'tool-activity-running')}>{header}</span>
        {open
          ? <ChevronDown aria-hidden="true" className="size-[13px] shrink-0 opacity-0 group-hover/thinking:opacity-100 group-focus-visible/thinking:opacity-100" />
          : <ChevronRight aria-hidden="true" className="size-[13px] shrink-0 opacity-0 group-hover/thinking:opacity-100 group-focus-visible/thinking:opacity-100" />}
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-200 ease-in-out"
        style={{ gridTemplateRows: open && details ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="model-selector-scrollbar max-h-[24rem] overflow-y-auto pr-2">
            <p className="mt-2 text-sm text-white/40 whitespace-pre-wrap leading-7">
              {details}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function splitThinkingContent(content: string): { header: string; details: string } {
  const normalized = content.trimStart()
  if (normalized.startsWith('**')) {
    const closing = normalized.indexOf('**', 2)
    if (closing < 0) {
      return { header: normalized.slice(2).trim() || 'Thinking', details: '' }
    }
    return {
      header: normalized.slice(2, closing).trim() || 'Thinking',
      details: normalized.slice(closing + 2).trim(),
    }
  }

  const [firstLine = '', ...rest] = normalized.split(/\r?\n/)
  return {
    header: firstLine.trim() || 'Thinking',
    details: rest.join('\n').trim(),
  }
}

// ── Tool call block ───────────────────────────────────────────────────────────


// Code block

// Chat uses the full Prism build so any language a model writes is highlighted.
function CodeBlock({ language, code }: { language: string; code: string }) {
  return <SharedCodeBlock code={code} language={language} highlighter={SyntaxHighlighter as never} />
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function BlinkCursor() {
  return (
    <span
      className="inline-block w-[2px] h-[14px] bg-white/40 ml-0.5 align-middle"
      style={{ animation: 'blink 1s step-end infinite' }}
    />
  )
}
