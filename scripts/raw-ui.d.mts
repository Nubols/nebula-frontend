import type ts from 'typescript'

export function rawJsxControl(
  element: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  source: ts.SourceFile,
  imported?: { module: string; name: string },
): string | undefined

export function rawCreatedControl(node: ts.Node, source: ts.SourceFile): string | undefined
