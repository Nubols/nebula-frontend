// The most distinctive colour of a logo, for accents that follow the selected
// model (Claude's orange, Gemini's blue). The logo is drawn small on a canvas;
// strongly coloured pixels vote by hue and the winning hue's average colour is
// used. Black, white and grey logos have no accent: callers fall back.

const cache = new Map<string, Promise<string | null>>()

/** Picks the dominant saturated colour from RGBA pixels, or null. Pure, for tests. */
export function dominantColor(pixels: ArrayLike<number>): string | null {
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }))
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const [r, g, b, a] = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]]
    if (a < 128) continue
    const max = Math.max(r, g, b) / 255
    const min = Math.min(r, g, b) / 255
    const lightness = (max + min) / 2
    const saturation = max === min ? 0 : (max - min) / (1 - Math.abs(2 * lightness - 1))
    if (saturation < 0.3 || lightness < 0.18 || lightness > 0.88) continue
    let hue: number
    if (max === r / 255) hue = ((g - b) / 255 / (max - min)) % 6
    else if (max === g / 255) hue = (b - r) / 255 / (max - min) + 2
    else hue = (r - g) / 255 / (max - min) + 4
    const bin = bins[Math.floor((((hue * 60) % 360) + 360) % 360 / 15)]
    bin.weight += saturation
    bin.r += r * saturation; bin.g += g * saturation; bin.b += b * saturation
  }
  const best = bins.reduce((top, bin) => (bin.weight > top.weight ? bin : top))
  if (best.weight < 1) return null
  const channel = (value: number) => Math.round(value / best.weight)
  return `rgb(${channel(best.r)} ${channel(best.g)} ${channel(best.b)})`
}

/** The accent colour of an image URL (cached), or null when it has none. */
export function iconAccent(url: string): Promise<string | null> {
  let pending = cache.get(url)
  if (!pending) {
    pending = new Promise(resolve => {
      if (typeof document === 'undefined') return resolve(null)
      const image = new Image()
      image.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 48
          const context = canvas.getContext('2d', { willReadFrequently: true })
          if (!context) return resolve(null)
          context.drawImage(image, 0, 0, 48, 48)
          resolve(dominantColor(context.getImageData(0, 0, 48, 48).data))
        } catch {
          resolve(null)
        }
      }
      image.onerror = () => resolve(null)
      image.src = url
    })
    cache.set(url, pending)
  }
  return pending
}
