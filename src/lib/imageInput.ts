export function imageSpans(value: string, labels: Iterable<string>) {
  const spans: { start: number; end: number }[] = []
  for (const label of labels) {
    let start = value.indexOf(label)
    while (start >= 0) { spans.push({ start, end: start + label.length }); start = value.indexOf(label, start + label.length) }
  }
  return spans.sort((a, b) => a.start - b.start)
}

/** Expand a browser edit touching an image marker to replace the whole marker. */
export function editImageTokens(previous: string, next: string, labels: Iterable<string>) {
  let start = 0
  while (start < previous.length && start < next.length && previous[start] === next[start]) start++
  let end = previous.length, nextEnd = next.length
  while (end > start && nextEnd > start && previous[end - 1] === next[nextEnd - 1]) { end--; nextEnd-- }
  const replacement = next.slice(start, nextEnd)
  for (const span of imageSpans(previous, labels)) {
    if ((start < span.end && end > span.start) || (start === end && start > span.start && start < span.end)) {
      start = Math.min(start, span.start); end = Math.max(end, span.end)
    }
  }
  return { value: previous.slice(0, start) + replacement + previous.slice(end), cursor: start + replacement.length }
}
