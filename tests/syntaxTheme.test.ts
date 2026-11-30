import { expect, test } from 'bun:test'
import { tags } from '@lezer/highlight'
import { codeForeground, editorSyntaxStyles, prismSyntaxStyle } from '../src/lib/syntaxTheme'

test('chat, file previews, and editor share the Prism color palette', () => {
  for (const theme of ['dark', 'light'] as const) {
    const prism = prismSyntaxStyle(theme)
    expect(codeForeground(theme)).toBe(prism['code[class*="language-"]'].color)
    for (const [tag, token] of [[tags.keyword, 'keyword'], [tags.string, 'string'], [tags.comment, 'comment']] as const) {
      const className = editorSyntaxStyles[theme].style([tag])
      expect(className).toBeTruthy()
      expect(editorSyntaxStyles[theme].module.getRules()).toContain(`.${className} {color: ${String(prism[token].color)};`)
    }
  }
})
