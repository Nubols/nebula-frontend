import { RuntimeUnavailable } from '../components/workspace/RuntimeUnavailable'
import RuntimeWorkspace from '../components/workspace/WorkspaceApp'
import { createMockRuntimePreview, isMockRuntimePreviewMode } from '../runtime/mockRuntime'
import { workspacePreviewScenario } from './scenarios'

const scenario = workspacePreviewScenario(new URLSearchParams(window.location.search).get('preview'))
const preview = createMockRuntimePreview(isMockRuntimePreviewMode(scenario.value) ? scenario.value : 'workspace')

export default function WorkspacePreview() {
  if (scenario.value === 'unavailable') {
    return <RuntimeUnavailable checking={false} onRetry={() => window.location.reload()} />
  }
  return <RuntimeWorkspace
    transport={preview.transport}
    {...preview.workspaceProps}
    initialSettingsSection={scenario.settingsSection}
  />
}
