import { describe, expect, test } from 'bun:test'
import { windowChromeStyle } from '../src/lib/windowChrome'

describe('windowChromeStyle', () => {
  test('a browser reserves no title bar', () => {
    expect(windowChromeStyle('none')).toEqual({})
  })
  test('Windows and Linux reserve the right for drawn controls', () => {
    const style = windowChromeStyle('controls-right', { extraRightControls: 1 }) as Record<string, string>
    expect(style['--desktop-titlebar-height']).toBe('2.25rem')
    expect(style['--desktop-window-controls-width']).toBe('11rem')
    expect(style['--desktop-sidebar-top-inset']).toBe('0px')
  })
  test('macOS moves the sidebar below the system buttons', () => {
    const style = windowChromeStyle('controls-left') as Record<string, string>
    expect(style['--desktop-sidebar-top-inset']).toBe('2.25rem')
    expect(style['--desktop-window-controls-width']).toBe('0rem')
  })
})
