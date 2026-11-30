import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { SegmentedControl } from '../../src/components/ui/segmented-control'
import { Switch } from '../../src/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../src/components/ui/tabs'
import { tabsListVariants, tabsTriggerVariants } from '../../src/components/ui/tabs-variants'
import { MultiSelect } from '../../src/components/ui/multi-select'

describe('selector primitives', () => {
  test('keeps the approved oversized segmented-control pill', () => {
    const markup = renderToStaticMarkup(
      <SegmentedControl
        ariaLabel="Runtime"
        value="standalone"
        options={[{ value: 'standalone', label: 'Standalone' }, { value: 'cloud', label: 'Nebula Cloud' }]}
        onValueChange={() => {}}
      />,
    )

    expect(markup).toContain('w-[calc(54%+4px)]')
    expect(markup).toContain('-inset-y-0.5')
    expect(markup).toContain('role="tablist"')
  })

  test('keeps multi-item tabs visually separate from segmented controls', () => {
    const list = tabsListVariants()
    const trigger = tabsTriggerVariants()

    expect(list).toContain('rounded-[var(--radius-control)]')
    expect(trigger).not.toContain('border-r')
    expect(trigger).toContain('data-[state=active]:bg-[var(--color-surface-tab-selected)]')
    expect(trigger).toContain('data-[state=active]:hover:bg-[var(--color-surface-tab-selected)]')
    expect(trigger).not.toContain('rounded-[var(--radius-pill)]')
  })

  test('renders Radix tab and switch semantics', () => {
    const tabs = renderToStaticMarkup(
      <Tabs defaultValue="one">
        <TabsList aria-label="Example tabs">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">First panel</TabsContent>
      </Tabs>,
    )
    const toggle = renderToStaticMarkup(<Switch aria-label="Enabled" defaultChecked />)

    expect(tabs).toContain('role="tablist"')
    expect(tabs).toContain('role="tab"')
    expect(toggle).toContain('role="switch"')
    expect(toggle).toContain('data-state="checked"')
  })

  test('supports a compact settings-row treatment', () => {
    const markup = renderToStaticMarkup(
      <MultiSelect appearance="row" options={[]} value={[]} onChange={() => {}} placeholder="None" />,
    )

    expect(markup).toContain('sm:w-52')
    expect(markup).toContain('bg-[var(--color-surface-field)]')
  })
})
