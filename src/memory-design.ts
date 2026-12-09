export type DesignPhoto = { id: string; type: 'photo'; x: number; y: number; rotation: number; size: number }
export type DesignSticker = { id: string; type: 'sticker'; emoji: string; x: number; y: number; rotation: number; size: number }
export type DesignMusic = { id: 'music'; type: 'music'; x: number; y: number; rotation: number }
export type DesignItem = DesignPhoto | DesignSticker | DesignMusic

const clamp = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

export function parseMemoryLayout(value: string | null | undefined): DesignItem[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { elements?: unknown }).elements)) return []
    return ((parsed as { elements: unknown[] }).elements).slice(0, 72).flatMap((raw): DesignItem[] => {
      if (!raw || typeof raw !== 'object') return []
      const item = raw as Record<string, unknown>
      const id = typeof item.id === 'string' ? item.id.slice(0, 80) : ''
      const x = clamp(item.x, 50, 7, 93)
      const y = clamp(item.y, 55, 8, 92)
      const rotation = clamp(item.rotation, 0, -25, 25)
      if (item.type === 'photo' && id) return [{ id, type: 'photo', x, y, rotation, size: clamp(item.size, 28, 18, 45) }]
      if (item.type === 'sticker' && id && typeof item.emoji === 'string') return [{ id, type: 'sticker', emoji: Array.from(item.emoji).slice(0, 4).join(''), x, y, rotation, size: clamp(item.size, 42, 28, 68) }]
      if (item.type === 'music') return [{ id: 'music', type: 'music', x, y, rotation }]
      return []
    })
  } catch {
    return []
  }
}

export function serializeMemoryLayout(elements: DesignItem[]) {
  return JSON.stringify({ version: 1, elements: elements.slice(0, 72) })
}
