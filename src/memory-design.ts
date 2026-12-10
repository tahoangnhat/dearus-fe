type DesignScale = { scaleX?: number; scaleY?: number; resizeWidth?: number; resizeHeight?: number }
export type MusicStyle = 'record' | 'vinyl' | 'cassette' | 'ticket'
export type TextFontKey = 'literata' | 'be-vietnam' | 'georgia' | 'cursive'
export type DesignPhoto = DesignScale & { id: string; type: 'photo'; x: number; y: number; rotation: number; size: number; note?: string; frameId?: string }
export type DesignSticker = DesignScale & { id: string; type: 'sticker'; emoji: string; x: number; y: number; rotation: number; size: number }
export type DesignMusic = DesignScale & { id: string; type: 'music'; x: number; y: number; rotation: number; url?: string; title?: string; style?: MusicStyle }
export type DesignNote = DesignScale & { id: string; type: 'note'; x: number; y: number; rotation: number; width: number; title: string; text: string }
export type DesignMap = DesignScale & { id: 'memory-map'; type: 'map'; x: number; y: number; rotation: number }
export type DesignText = DesignScale & { id: string; type: 'text'; x: number; y: number; rotation: number; width: number; text: string; fontFamily: TextFontKey; fontSize: number; color: string; align: 'left' | 'center' | 'right'; bold: boolean; italic: boolean; letterSpacing: number; lineHeight: number }
export type DesignCounter = DesignScale & { id: 'love-counter'; type: 'counter'; x: number; y: number; rotation: number }
export type DesignGift = DesignScale & { id: string; type: 'gift'; x: number; y: number; rotation: number; photoId?: string }
export type DesignItem = DesignPhoto | DesignSticker | DesignMusic | DesignNote | DesignMap | DesignText | DesignCounter | DesignGift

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
      const rawScaleX = clamp(item.scaleX, 1, 0.35, 3)
      const rawScaleY = clamp(item.scaleY, 1, 0.35, 3)
      // Older canvas data used independent X/Y transforms for edge dragging. Normalize
      // those to a single scale so old text and artwork no longer appear stretched.
      const uniformScale = clamp((rawScaleX + rawScaleY) / 2, 1, 0.35, 3)
      const scaleX = uniformScale
      const scaleY = uniformScale
      const resizeWidth = typeof item.resizeWidth === 'number' && Number.isFinite(item.resizeWidth) ? clamp(item.resizeWidth, 280, 42, 1600) : undefined
      const resizeHeight = typeof item.resizeHeight === 'number' && Number.isFinite(item.resizeHeight) ? clamp(item.resizeHeight, 220, 42, 1200) : undefined
      const resize = { resizeWidth, resizeHeight }
      if (item.type === 'photo' && id) return [{ id, type: 'photo', x, y, rotation, scaleX, scaleY, size: clamp(item.size, 22, 14, 46), note: typeof item.note === 'string' ? item.note.slice(0, 500) : '', frameId: typeof item.frameId === 'string' ? item.frameId.slice(0, 80) : 'polaroid' }]
      if (item.type === 'sticker' && id && typeof item.emoji === 'string') return [{ id, type: 'sticker', emoji: Array.from(item.emoji).slice(0, 4).join(''), x, y, rotation, scaleX, scaleY, ...resize, size: clamp(item.size, 44, 28, 84) }]
      if (item.type === 'music' && id) return [{ id, type: 'music', x, y, rotation, scaleX, scaleY, ...resize, url: typeof item.url === 'string' ? item.url.slice(0, 500) : undefined, title: typeof item.title === 'string' ? item.title.slice(0, 120) : undefined, style: ['record', 'vinyl', 'cassette', 'ticket'].includes(String(item.style)) ? item.style as MusicStyle : 'record' }]
      if (item.type === 'note' && id) return [{ id, type: 'note', x, y, rotation, scaleX, scaleY, ...resize, width: clamp(item.width, 250, 190, 380), title: typeof item.title === 'string' ? item.title.slice(0, 120) : '', text: typeof item.text === 'string' ? item.text.slice(0, 3000) : '' }]
      if (item.type === 'map') return [{ id: 'memory-map', type: 'map', x, y, rotation, scaleX, scaleY, ...resize }]
      if (item.type === 'text' && id) {
        const fonts: TextFontKey[] = ['literata', 'be-vietnam', 'georgia', 'cursive']
        const align = ['left', 'center', 'right'].includes(String(item.align)) ? item.align as DesignText['align'] : 'center'
        const color = typeof item.color === 'string' && /^#[0-9a-f]{6}$/i.test(item.color) ? item.color : '#254f55'
        return [{ id, type: 'text', x, y, rotation, scaleX, scaleY, ...resize, width: clamp(item.width, 280, 120, 600), text: typeof item.text === 'string' ? item.text.slice(0, 5000) : '', fontFamily: fonts.includes(item.fontFamily as TextFontKey) ? item.fontFamily as TextFontKey : 'literata', fontSize: clamp(item.fontSize, 30, 12, 96), color, align, bold: item.bold === true, italic: item.italic === true, letterSpacing: clamp(item.letterSpacing, 0, -1, 12), lineHeight: clamp(item.lineHeight, 1.35, 1, 2.4) }]
      }
      if (item.type === 'counter') return [{ id: 'love-counter', type: 'counter', x, y, rotation, scaleX, scaleY, ...resize }]
      if (item.type === 'gift' && id) return [{ id, type: 'gift', x, y, rotation, scaleX, scaleY, ...resize, photoId: typeof item.photoId === 'string' ? item.photoId.slice(0, 80) : undefined }]
      return []
    })
  } catch {
    return []
  }
}

export function serializeMemoryLayout(elements: DesignItem[]) {
  return JSON.stringify({ version: 1, elements: elements.slice(0, 200) })
}
