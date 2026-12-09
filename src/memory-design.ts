type DesignScale = { scaleX?: number; scaleY?: number }
export type DesignPhoto = DesignScale & { id: string; type: 'photo'; x: number; y: number; rotation: number; size: number; note?: string }
export type DesignSticker = DesignScale & { id: string; type: 'sticker'; emoji: string; x: number; y: number; rotation: number; size: number }
export type DesignMusic = DesignScale & { id: string; type: 'music'; x: number; y: number; rotation: number; url?: string; title?: string }
export type DesignNote = DesignScale & { id: string; type: 'note'; x: number; y: number; rotation: number; width: number; title: string; text: string }
export type DesignMap = DesignScale & { id: 'memory-map'; type: 'map'; x: number; y: number; rotation: number }
export type DesignItem = DesignPhoto | DesignSticker | DesignMusic | DesignNote | DesignMap

const clamp = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

export function parseMemoryLayout(value: string | null | undefined): DesignItem[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { elements?: unknown }).elements)) return []
    return ((parsed as { elements: unknown[] }).elements).slice(0, 200).flatMap((raw): DesignItem[] => {
      if (!raw || typeof raw !== 'object') return []
      const item = raw as Record<string, unknown>
      const id = typeof item.id === 'string' ? item.id.slice(0, 80) : ''
      const x = clamp(item.x, 50, 3, 97)
      const y = clamp(item.y, 45, 2, 98)
      const rotation = clamp(item.rotation, 0, -45, 45)
      const scaleX = clamp(item.scaleX, 1, 0.35, 3)
      const scaleY = clamp(item.scaleY, 1, 0.35, 3)
      if (item.type === 'photo' && id) return [{ id, type: 'photo', x, y, rotation, scaleX, scaleY, size: clamp(item.size, 22, 14, 46), note: typeof item.note === 'string' ? item.note.slice(0, 500) : '' }]
      if (item.type === 'sticker' && id && typeof item.emoji === 'string') return [{ id, type: 'sticker', emoji: Array.from(item.emoji).slice(0, 4).join(''), x, y, rotation, scaleX, scaleY, size: clamp(item.size, 44, 28, 84) }]
      if (item.type === 'music' && id) return [{ id, type: 'music', x, y, rotation, scaleX, scaleY, url: typeof item.url === 'string' ? item.url.slice(0, 500) : undefined, title: typeof item.title === 'string' ? item.title.slice(0, 120) : undefined }]
      if (item.type === 'note' && id) return [{ id, type: 'note', x, y, rotation, scaleX, scaleY, width: clamp(item.width, 250, 190, 380), title: typeof item.title === 'string' ? item.title.slice(0, 120) : '', text: typeof item.text === 'string' ? item.text.slice(0, 3000) : '' }]
      if (item.type === 'map') return [{ id: 'memory-map', type: 'map', x, y, rotation, scaleX, scaleY }]
      return []
    })
  } catch {
    return []
  }
}

export function serializeMemoryLayout(elements: DesignItem[]) {
  return JSON.stringify({ version: 1, elements: elements.slice(0, 200) })
}
