import type { createElementProps } from 'react-syntax-highlighter'

type SyntaxNode = createElementProps['node']

export function splitSyntaxNodesAtLineBreaks(nodes: SyntaxNode[]): SyntaxNode[][] {
  const lines: SyntaxNode[][] = [[]]

  for (const node of nodes) {
    let fragments: SyntaxNode[][]
    if (node.type === 'text') {
      fragments = String(node.value ?? '').split('\n').map(value => [{ ...node, value }])
    } else if (node.children?.length) {
      fragments = splitSyntaxNodesAtLineBreaks(node.children).map(children => [{ ...node, children }])
    } else {
      fragments = [[node]]
    }

    fragments.forEach((fragment, index) => {
      if (index > 0) lines.push([])
      lines[lines.length - 1].push(...fragment)
    })
  }

  return lines
}
