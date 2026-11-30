import { highlightCode, type Highlighter } from '@lezer/highlight'
import type { LanguageSupport } from '@codemirror/language'
import type { DiffLine } from './toolPresentation'

export interface DiffSyntaxToken { text: string; className: string }

export function highlightDiffSyntax(lines: DiffLine[], support: LanguageSupport, highlighter: Highlighter): DiffSyntaxToken[][] {
  const result: DiffSyntaxToken[][] = lines.map(() => [])
  // Parse the two sides independently so a removed line cannot alter the
  // syntax state of an added line (or vice versa).
  for (const included of [(kind: DiffLine['kind']) => kind !== 'add' && kind !== 'meta', (kind: DiffLine['kind']) => kind !== 'remove' && kind !== 'meta']) {
    const indices = lines.flatMap((line, index) => included(line.kind) ? [index] : [])
    if (!indices.length) continue
    for (const index of indices) result[index] = []
    const source = indices.map(index => lines[index].text).join('\n')
    let row = 0
    highlightCode(source, support.language.parser.parse(source), highlighter,
      (text, className) => { result[indices[row]].push({ text, className }) },
      () => { row++ })
  }
  return result
}
