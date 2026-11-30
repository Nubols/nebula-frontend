import { expect, test } from 'bun:test'
import type { createElementProps } from 'react-syntax-highlighter'
import { refractor } from 'refractor/all'
import { splitSyntaxNodesAtLineBreaks } from '../src/lib/workspaceSyntax'

test('file preview retains syntax styling across multiline tokens', () => {
  const tree = refractor.highlight('"""\nfirst comment line\nsecond comment line\n"""', 'python')
  const rows = splitSyntaxNodesAtLineBreaks(tree.children as createElementProps['node'][])

  expect(rows).toHaveLength(4)
  for (const row of rows) {
    const token = row.find(node => node.type === 'element')
    expect(token?.properties?.className).toContain('triple-quoted-string')
  }
})

test('file preview splitting preserves line breaks between adjacent syntax nodes', () => {
  const rows = splitSyntaxNodesAtLineBreaks([
    { type: 'text', value: 'before\n' },
    { type: 'element', tagName: 'span', properties: { className: ['token', 'comment'] }, children: [{ type: 'text', value: 'inside\ncomment' }] },
    { type: 'text', value: '\nafter' },
  ])

  expect(rows).toHaveLength(4)
  expect(rows.map(row => row.map(node => node.type === 'text' ? node.value : node.children?.[0]?.value))).toEqual([
    ['before'],
    ['', 'inside'],
    ['comment', ''],
    ['after'],
  ])
})
