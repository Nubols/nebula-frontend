/**
 * Rewrites the math delimiters models commonly write into the `$$` form that
 * remark-math parses (with single-dollar math turned off, so prices stay text):
 *
 * - `\[ … \]` on its own lines becomes a display block, elsewhere inline math.
 * - `\( … \)` becomes inline math.
 * - `$…$` becomes inline math only under Pandoc's rule: no space just inside
 *   either dollar and the closing one not followed by a digit. "$5 and $10"
 *   is left alone.
 *
 * Fenced code blocks and inline code spans are never touched.
 */
export function normalizeMathDelimiters(markdown: string): string {
  if (!/\\[[(]|\$/.test(markdown)) return markdown
  const out: string[] = []
  const lines = markdown.split('\n')
  let fence: string | null = null
  let prose: string[] = []
  const flush = () => {
    if (prose.length) out.push(rewriteProse(prose.join('\n')))
    prose = []
  }
  for (const line of lines) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence) {
      out.push(line)
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null
    } else if (marker) {
      flush()
      fence = marker
      out.push(line)
    } else {
      prose.push(line)
    }
  }
  flush()
  return out.join('\n')
}

/** Rewrites one run of prose lines, skipping inline code spans. */
function rewriteProse(text: string): string {
  let result = ''
  let index = 0
  while (index < text.length) {
    const tick = text.indexOf('`', index)
    const end = tick < 0 ? text.length : tick
    result += rewriteMath(text.slice(index, end))
    if (tick < 0) break
    const run = /^`+/.exec(text.slice(tick))![0]
    const close = text.indexOf(run, tick + run.length)
    if (close < 0) {
      result += text.slice(tick)
      break
    }
    result += text.slice(tick, close + run.length)
    index = close + run.length
  }
  return result
}

function rewriteMath(text: string): string {
  return text
    // \[ … \] alone on its lines: a display block.
    .replace(/(^|\n)([ \t]*)\\\[([\s\S]+?)\\\][ \t]*(?=\n|$)/g, (_, start: string, indent: string, body: string) =>
      `${start}${indent}$$\n${indent}${body.trim()}\n${indent}$$`)
    // \[ … \] inside a sentence, and \( … \): inline math.
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, body: string) => `$$${body.trim()}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, body: string) => `$$${body.trim()}$$`)
    // $…$ under Pandoc's rule; existing $$ pairs are skipped.
    .replace(/(\$\$[\s\S]+?\$\$)|(?<![\\$])\$(?![\s$])([^$\n]+?)(?<![\s\\])\$(?![\d$])/g,
      (_, existing: string | undefined, body: string | undefined) => existing ?? `$$${body}$$`)
}
