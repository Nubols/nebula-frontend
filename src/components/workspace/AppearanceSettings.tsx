import { SettingsPage, SettingsRow, SettingsSection } from '#nubols/components/ui/settings-layout'
import { ThemeModePicker } from '#nubols/components/ui/theme-mode-picker'
import { Switch } from '#nubols/components/ui/switch'
import { useBorderPreference, useThemePreference } from '#nubols/theme/theme'

export function AppearanceSettings() {
  const { preference, resolvedTheme, setPreference } = useThemePreference()
  const { enabled: bordersEnabled, setEnabled: setBordersEnabled } = useBorderPreference()

  return (
    <SettingsPage title="Appearance">
      <SettingsSection>
        <SettingsRow
          label="Color mode"
          description={preference === 'system' ? `Follows your system, currently ${resolvedTheme}.` : `Always ${preference}.`}
        >
          <ThemeModePicker value={preference} onChange={setPreference} />
        </SettingsRow>
        <SettingsRow label="Surface borders" description="A thin outline around controls and panels.">
          <Switch aria-label="Surface borders" checked={bordersEnabled} onCheckedChange={setBordersEnabled} />
        </SettingsRow>
      </SettingsSection>
    </SettingsPage>
  )
}
