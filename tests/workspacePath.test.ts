import { describe, expect, test } from 'bun:test'
import { DEFAULT_WORKSPACE_ROOT, initialWorkspaceDirectory, resolveWorkspaceDirectory, projectDirectoryLabel } from '../src/lib/workspacePath'

test('cached workspace metadata keeps the root label stable before session details arrive', () => {
  const cwd = '/mnt/c/Users/Jorge/NebulaWorkspace'
  expect(projectDirectoryLabel(cwd, cwd)).toBe('Workspace')
  expect(projectDirectoryLabel(cwd + '/', cwd)).toBe('Workspace')
  expect(projectDirectoryLabel('C:\\Users\\Jorge\\NebulaWorkspace\\', 'C:/Users/Jorge/NebulaWorkspace')).toBe('Workspace')
  expect(projectDirectoryLabel(cwd + '/my-project', cwd)).toBe('my-project')
  expect(projectDirectoryLabel(cwd + '/NebulaWorkspace', cwd)).toBe('NebulaWorkspace')
})

describe('workspace file paths', () => {
  test('defaults an unset chat directory to the runtime workspace root', () => {
    expect(initialWorkspaceDirectory(undefined, undefined)).toEqual({
      absolutePath: DEFAULT_WORKSPACE_ROOT,
      relativePath: '.',
    })
    expect(initialWorkspaceDirectory('.', DEFAULT_WORKSPACE_ROOT).absolutePath).toBe(DEFAULT_WORKSPACE_ROOT)
  })

  test('uses the active chat directory as a workspace-relative browser root', () => {
    expect(initialWorkspaceDirectory('/home/nebula/workspace/project/nested', DEFAULT_WORKSPACE_ROOT)).toEqual({
      absolutePath: '/home/nebula/workspace/project/nested',
      relativePath: 'project/nested',
    })
    expect(resolveWorkspaceDirectory('project/../other', DEFAULT_WORKSPACE_ROOT)).toEqual({
      absolutePath: '/home/nebula/workspace/other',
      relativePath: 'other',
    })
  })

  test('rejects paths outside the runtime workspace and falls back for an external chat cwd', () => {
    expect(() => resolveWorkspaceDirectory('/etc', DEFAULT_WORKSPACE_ROOT)).toThrow('inside /home/nebula/workspace')
    expect(initialWorkspaceDirectory('/tmp/project', DEFAULT_WORKSPACE_ROOT).relativePath).toBe('.')
  })
})


test('filesystem-root workspaces can browse children without losing the first path character', () => {
  expect(resolveWorkspaceDirectory('/etc/config', '/')).toEqual({
    absolutePath: '/etc/config', relativePath: 'etc/config',
  })
  expect(resolveWorkspaceDirectory('project/../other', '/')).toEqual({
    absolutePath: '/other', relativePath: 'other',
  })
  expect(initialWorkspaceDirectory('/home/nebula', '/')).toEqual({
    absolutePath: '/home/nebula', relativePath: 'home/nebula',
  })
  expect(resolveWorkspaceDirectory('/', '/')).toEqual({ absolutePath: '/', relativePath: '.' })
})

test('workspace confinement rejects sibling prefixes and parent traversal', () => {
  expect(() => resolveWorkspaceDirectory('/workspace-other/project', '/workspace')).toThrow('inside /workspace')
  expect(() => resolveWorkspaceDirectory('../private', '/workspace')).toThrow('inside /workspace')
  expect(resolveWorkspaceDirectory('/workspace/nested/../project', '/workspace')).toEqual({
    absolutePath: '/workspace/project', relativePath: 'project',
  })
})
