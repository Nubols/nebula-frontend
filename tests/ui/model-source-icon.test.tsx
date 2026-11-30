import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { ModelSourceIcon } from '../../src/components/ui/model-icon'
import { TooltipProvider } from '../../src/components/ui/tooltip'

const source = (provider: string | undefined, model: string) => {
  const html = renderToStaticMarkup(<TooltipProvider><ModelSourceIcon model={model} provider={provider} /></TooltipProvider>)
  return /aria-label="([^"]+) source"/.exec(html)?.[1]
}

test('subscriptions show the product, API keys show the company', () => {
  expect(source('claude-agent', 'claude-opus-5-5')).toBe('Claude Code')
  expect(source('anthropic', 'claude-opus-5-5')).toBe('Anthropic API')
  expect(source('codex', 'gpt-5.6')).toBe('Codex')
  expect(source('openai', 'gpt-5.6')).toBe('OpenAI API')
})

test('the provider wins over the model name', () => {
  expect(source('openrouter', 'anthropic/claude-opus-5-5')).toBe('OpenRouter')
  expect(source('opencode-go', 'kimi-k2.6')).toBe('OpenCode Go')
  expect(source('ollama', 'qwen3:8b')).toBe('Ollama')
})

test('without a provider the model name decides', () => {
  expect(source(undefined, 'gpt-5.6')).toBe('Codex')
  expect(source(undefined, 'claude-opus-5-5')).toBe('Claude Code')
})
