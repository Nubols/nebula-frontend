import { HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import type { ResolvedTheme } from '#nebula/theme/theme'
import { codeForeground, prismSyntaxStyle } from '#nebula/lib/prismStyle'

export { codeForeground, codeTypography, prismSyntaxStyle } from '#nebula/lib/prismStyle'

function editorStyle(theme: ResolvedTheme): HighlightStyle {
  const prism = prismSyntaxStyle(theme)
  const color = (token: string) => String(prism[token]?.color ?? codeForeground(theme))
  return HighlightStyle.define([
    { tag: tags.comment, color: color('comment'), fontStyle: 'italic' },
    { tag: tags.keyword, color: color('keyword') },
    { tag: [tags.number, tags.bool, tags.null, tags.atom], color: color('number') },
    { tag: [tags.string, tags.character, tags.attributeValue, tags.regexp], color: color('string') },
    { tag: [tags.typeName, tags.className, tags.attributeName], color: color('class-name') },
    { tag: [tags.propertyName, tags.tagName, tags.heading], color: color('property') },
    { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: color('function') },
    { tag: [tags.variableName, tags.operator], color: color('variable') },
    { tag: [tags.link, tags.url], color: color('url') },
    { tag: tags.strong, fontWeight: 'bold' },
    { tag: tags.emphasis, fontStyle: 'italic' },
  ])
}

export const editorSyntaxStyles = { dark: editorStyle('dark'), light: editorStyle('light') }
