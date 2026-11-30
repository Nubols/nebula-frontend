import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { DocumentAdvanced, DocumentBody, DocumentEditor, DocumentIdentity, DocumentSection } from '../../src/components/ui/document-editor'

describe('document editor primitives', () => {
  test('renders borderless identity fields and a focused writing surface', () => {
    const html = renderToStaticMarkup(
      <DocumentEditor>
        <DocumentIdentity name="" description="" onNameChange={() => {}} onDescriptionChange={() => {}} />
        <DocumentSection title="Instructions">
          <DocumentBody placeholder="Describe the role." />
        </DocumentSection>
        <DocumentAdvanced><button type="button">Tools</button></DocumentAdvanced>
      </DocumentEditor>,
    )

    expect(html).toContain('aria-label="Name"')
    expect(html).toContain('placeholder="Title"')
    expect(html).toContain('placeholder="Description..."')
    expect(html).toContain('placeholder="Describe the role."')
    expect(html).toContain('resize-none')
    expect(html).toContain('field-sizing:content')
    expect(html).not.toContain('Advanced settings')
    expect(html).not.toContain('ui-border-surface')
  })

  test('can omit descriptions for formats that do not persist them', () => {
    const html = renderToStaticMarkup(
      <DocumentIdentity name="rule" description="ignored" showDescription={false} onNameChange={() => {}} onDescriptionChange={() => {}} />,
    )
    expect(html).not.toContain('aria-label="Description"')
  })
})
