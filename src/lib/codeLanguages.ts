import { PrismLight } from 'react-syntax-highlighter'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import c from 'react-syntax-highlighter/dist/esm/languages/prism/c'
import cpp from 'react-syntax-highlighter/dist/esm/languages/prism/cpp'
import diff from 'react-syntax-highlighter/dist/esm/languages/prism/diff'
import docker from 'react-syntax-highlighter/dist/esm/languages/prism/docker'
import go from 'react-syntax-highlighter/dist/esm/languages/prism/go'
import http from 'react-syntax-highlighter/dist/esm/languages/prism/http'
import ini from 'react-syntax-highlighter/dist/esm/languages/prism/ini'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx'
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown'
import powershell from 'react-syntax-highlighter/dist/esm/languages/prism/powershell'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import rust from 'react-syntax-highlighter/dist/esm/languages/prism/rust'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import toml from 'react-syntax-highlighter/dist/esm/languages/prism/toml'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml'

// A compact language set keeps pages that only show code small. Chat passes the
// full Prism build as `highlighter` to cover every language a model may write.
const languages = { bash, c, cpp, diff, docker, go, http, ini, javascript, json, jsx, markdown, powershell, python, rust, sql, toml, tsx, typescript, yaml }
for (const [name, grammar] of Object.entries(languages)) PrismLight.registerLanguage(name, grammar)

const aliases: Record<string, string> = {
  sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', jsonc: 'json', json5: 'json', js: 'javascript',
  ts: 'typescript', md: 'markdown', yml: 'yaml', ps1: 'powershell', dockerfile: 'docker', 'c++': 'cpp', py: 'python', rs: 'rust',
}

/** The Prism language name for a fence label, or '' for plain text. */
export function codeLanguage(label: string | undefined): string {
  const name = (label ?? '').trim().toLowerCase()
  const resolved = aliases[name] ?? name
  return resolved in languages ? resolved : ''
}

