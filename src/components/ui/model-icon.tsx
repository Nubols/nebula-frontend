import { Sparkles } from 'lucide-react'
import { cn } from '#nubols/lib/utils'
import { companyPresentation, sourcePresentation, type IconPresentation } from './model-icon-presentation'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

export interface ModelIconProps {
  model: string
  provider?: string
  className?: string
}

function AssetIcon({ presentation, size }: { presentation: IconPresentation; size: number }) {
  const dimensions = { width: size, height: size }
  if (presentation.lightAsset) {
    return (
      <>
        <img
          src={presentation.asset}
          alt=""
          aria-hidden="true"
          className="model-icon-dark-only shrink-0 object-contain"
          style={dimensions}
        />
        <img
          src={presentation.lightAsset}
          alt=""
          aria-hidden="true"
          className="model-icon-light-only shrink-0 object-contain"
          style={dimensions}
        />
      </>
    )
  }
  return (
    <img
      src={presentation.asset}
      alt=""
      aria-hidden="true"
      className={cn('block shrink-0 object-contain', presentation.themeClassName)}
      style={dimensions}
    />
  )
}

function PresentationIcon({ presentation, size }: { presentation: IconPresentation; size: number }) {
  if (presentation.asset) return <AssetIcon presentation={presentation} size={size} />
  const Icon = presentation.icon ?? Sparkles
  return (
    <Icon
      aria-hidden="true"
      size={size}
      className="block shrink-0"
      style={presentation.color ? { color: presentation.color } : undefined}
    />
  )
}

export function ModelCompanyIcon({ model, provider, className }: ModelIconProps) {
  const presentation = companyPresentation(provider, model)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          aria-label={`${presentation.label} company`}
          className={cn('inline-flex size-4 shrink-0 items-center justify-center leading-none', className)}
        >
          <PresentationIcon presentation={presentation} size={15} />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">{presentation.label}</TooltipContent>
    </Tooltip>
  )
}

export function ModelSourceIcon({ model, provider, className }: ModelIconProps) {
  const presentation = sourcePresentation(provider, model)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          aria-label={`${presentation.label} source`}
          className={cn('inline-flex size-4 shrink-0 items-center justify-center leading-none text-white/35', className)}
        >
          <PresentationIcon presentation={presentation} size={14} />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">{presentation.label}</TooltipContent>
    </Tooltip>
  )
}
