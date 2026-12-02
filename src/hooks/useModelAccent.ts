import { useEffect, useState } from 'react'
import { companyPresentation } from '../components/ui/model-icon-presentation'
import { iconAccent } from '#nubols/lib/iconAccent'

/** The model's logo colour, for controls that belong to it; null until known or when the logo has none. */
export function useModelAccent(model: string, provider?: string): string | null {
  const presentation = companyPresentation(provider, model)
  const asset = presentation.asset
  const [accent, setAccent] = useState<{ asset?: string; color: string | null }>({ color: null })
  useEffect(() => {
    if (!asset) return
    let active = true
    void iconAccent(asset).then(color => { if (active) setAccent({ asset, color }) })
    return () => { active = false }
  }, [asset])
  if (!asset) return presentation.color ?? null
  return accent.asset === asset ? accent.color : null
}
