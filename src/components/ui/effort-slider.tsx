import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '#nebula/lib/utils'

const THUMB = 22 // px; the track's ends leave room for half a thumb

/**
 * A stepped slider for reasoning effort: a pill track with one dot per level
 * and a filled part up to the thumb. The thumb follows the pointer smoothly
 * while dragging and settles on the nearest level when released.
 */
export function EffortSlider<T extends string>({
  options,
  value,
  onChange,
  label,
  valueText,
  accent,
  className,
}: {
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  label: string
  valueText: string
  /** Fill colour, usually the selected model's logo colour. */
  accent?: string | null
  className?: string
}) {
  const track = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null) // 0..1 while dragging
  const steps = Math.max(1, options.length - 1)
  const index = Math.max(0, options.indexOf(value))
  const position = drag ?? index / steps

  const fractionAt = (clientX: number) => {
    const box = track.current?.getBoundingClientRect()
    if (!box || box.width <= THUMB) return position
    return Math.min(1, Math.max(0, (clientX - box.left - THUMB / 2) / (box.width - THUMB)))
  }
  const select = (fraction: number) => {
    const next = options[Math.round(fraction * steps)]
    if (next !== undefined && next !== value) onChange(next)
  }
  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || options.length < 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const fraction = fractionAt(event.clientX)
    setDrag(fraction)
    select(fraction)
  }
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag === null) return
    const fraction = fractionAt(event.clientX)
    setDrag(fraction)
    select(fraction)
  }
  const release = () => setDrag(null)
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }
    const next = event.key in moves ? index + moves[event.key]
      : event.key === 'Home' ? 0
        : event.key === 'End' ? options.length - 1
          : null
    if (next === null) return
    event.preventDefault()
    const option = options[Math.min(options.length - 1, Math.max(0, next))]
    if (option !== undefined && option !== value) onChange(option)
  }
  const at = (fraction: number) => `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${fraction})`
  const settle = drag === null ? 'duration-200 ease-out' : 'duration-0'

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={options.length - 1}
      aria-valuenow={index}
      aria-valuetext={valueText}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={keyDown}
      className={cn(
        'relative h-6 w-full cursor-pointer touch-none select-none rounded-full bg-[var(--color-surface-input)] outline-none focus-visible:[outline:var(--focus-ring-width)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-2',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 rounded-full transition-[width,background-color]', settle)}
        style={{ width: `calc(${at(position)} + ${THUMB / 2}px)`, background: accent ?? 'var(--color-text-subtle)' }}
      />
      {options.map((option, stop) => (
        <span
          key={option}
          aria-hidden="true"
          className={cn(
            'absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full',
            stop / steps <= position ? 'bg-white/35' : 'bg-[var(--color-effort-step)]',
          )}
          style={{ left: at(stop / steps) }}
        />
      ))}
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1/2 rounded-full bg-[var(--color-effort-thumb)] shadow-[var(--shadow-effort-thumb)] transition-[left,transform]',
          settle,
          drag === null ? 'scale-100 hover:scale-[1.15]' : 'scale-[1.15]',
        )}
        style={{ left: at(position), width: THUMB, height: THUMB, translate: '-50% -50%' }}
      />
    </div>
  )
}
