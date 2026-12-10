import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { api, type Photo, type PublicWorkspace, type StoreItem, type Workspace } from './api'
import { parseMemoryLayout, serializeMemoryLayout, type DesignItem, type DesignMap, type DesignMusic, type DesignNote, type DesignPhoto, type DesignSticker, type DesignText, type MusicStyle, type TextFontKey } from './memory-design'

type SettingsRenderer = (openShop: () => void) => ReactNode
type CoupleCanvasProps = {
  data: Workspace
  onReload: () => Promise<void>
  onLogout: () => void
  onNotify: (message: string) => void
  settingsContent: SettingsRenderer
  shopContent: ReactNode
  notificationContent?: ReactNode
}
type Drag = { id: string; pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean }
type ResizeDrag = { id: string; pointerId: number; axis: 'x' | 'y'; startCoordinate: number; startSize: number; startWidth: number; startHeight: number; minWidth: number; minHeight: number; itemScale: number }
type LightboxPhoto = Photo
type CanvasItemStyle = CSSProperties & { '--item-rotation': string; '--photo-size': string }
type SeedItem = Omit<DesignPhoto, 'x' | 'y'> | Omit<DesignSticker, 'x' | 'y'> | Omit<DesignMusic, 'x' | 'y'> | Omit<DesignNote, 'x' | 'y'> | Omit<DesignMap, 'x' | 'y'>

const stickerChoices = ['♡', '🌷', '✿', '🦋', '🎀', '☁️', '🍓', '✦', '🐻', '🌙', '🕊️', '💌', '☀️', '☕', '🪻', '✨']
const photoFramePresets = [
  { id: 'polaroid', label: 'Ảnh lấy liền', detail: 'Viền giấy trắng' },
  { id: 'film', label: 'Thước phim', detail: 'Khung phim hoài niệm' },
  { id: 'tape', label: 'Băng dính', detail: 'Dán ảnh vào sổ' },
  { id: 'soft', label: 'Góc mềm', detail: 'Viền màu dịu' },
  { id: 'none', label: 'Không khung', detail: 'Giữ ảnh nguyên bản' },
]
const textFonts: { value: TextFontKey; label: string }[] = [
  { value: 'literata', label: 'Literata · cổ điển' },
  { value: 'be-vietnam', label: 'Be Vietnam · hiện đại' },
  { value: 'georgia', label: 'Georgia · thanh lịch' },
  { value: 'cursive', label: 'Nét viết tay' },
]
const musicStyles: { value: MusicStyle; label: string; motif: string }[] = [
  { value: 'record', label: 'Giai điệu', motif: '♫' },
  { value: 'vinyl', label: 'Đĩa than', motif: '◉' },
  { value: 'cassette', label: 'Cassette', motif: '▰' },
  { value: 'ticket', label: 'Vé xem nhạc', motif: '♪' },
]

export default function CoupleCanvas({ data, onReload, onLogout, onNotify, settingsContent, shopContent, notificationContent }: CoupleCanvasProps) {
  const [items, setItems] = useState<DesignItem[]>(() => data.canvasJson ? parseMemoryLayout(data.canvasJson) : seedCanvas(data))
  const itemsRef = useRef(items)
  const saveTimer = useRef<number | null>(null)
  const saveVersion = useRef(0)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  const initialSave = useRef(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const resizeDrag = useRef<ResizeDrag | null>(null)
  const ignoreClick = useRef(false)
  const onNotifyRef = useRef(onNotify)
  const [selected, setSelected] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [stickerPicker, setStickerPicker] = useState(false)
  const [itemPicker, setItemPicker] = useState(false)
  const [photoFrameDialog, setPhotoFrameDialog] = useState(false)
  const [frameTarget, setFrameTarget] = useState<'upload' | 'selected'>('upload')
  const [frameChoice, setFrameChoice] = useState('polaroid')
  const frameChoiceRef = useRef('polaroid')
  const [giftDialog, setGiftDialog] = useState<string | null>(null)
  const [textEditorOpen, setTextEditorOpen] = useState(false)
  const [musicDialog, setMusicDialog] = useState(false)
  const [musicUrl, setMusicUrl] = useState('')
  const [musicTitle, setMusicTitle] = useState('')
  const [musicStyle, setMusicStyle] = useState<MusicStyle>('record')
  const [lightbox, setLightbox] = useState<LightboxPhoto | null>(null)
  const [dialog, setDialog] = useState<'settings' | 'shop' | null>(() => new URLSearchParams(location.search).has('order') ? 'shop' : null)
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved')
  const [actionError, setActionError] = useState('')
  const photoLookup = useMemo(() => new Map(data.photos.map(photo => [photo.id, photo])), [data.photos])
  const mapSticker = data.items.find(item => item.featureKey === 'MEMORY_MAP')
  const mapAvailable = Boolean(mapSticker?.owned && mapSticker.applied && data.mapLocation)
  const ownedFrames = data.items.filter(item => item.featureKey === 'PHOTO_FRAME' && item.owned)

  onNotifyRef.current = onNotify
  itemsRef.current = items

  const queueSave = useCallback((next: DesignItem[]) => {
    itemsRef.current = next
    setItems(next)
    setSaveState('saving')
    const version = ++saveVersion.current
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      saveQueue.current = saveQueue.current.catch(() => undefined).then(async () => {
        await api('/api/couple/canvas', { method: 'PUT', body: JSON.stringify({ canvasJson: serializeMemoryLayout(next) }) })
        if (version === saveVersion.current) setSaveState('saved')
      }).catch(error => {
        if (version === saveVersion.current) setSaveState('error')
        onNotifyRef.current(error instanceof Error ? 'Chưa đồng bộ được trang. Hãy kiểm tra kết nối rồi thử lại.' : 'Chưa đồng bộ được trang.')
      })
    }, 550)
  }, [])

  useEffect(() => {
    if (data.canvasJson) return
    if (initialSave.current) return
    initialSave.current = true
    queueSave(itemsRef.current)
  }, [data.canvasJson, queueSave])

  useEffect(() => () => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const closeIfOutside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeIfOutside)
    return () => document.removeEventListener('pointerdown', closeIfOutside)
  }, [menuOpen])

  const updateItem = (id: string, transform: (item: DesignItem) => DesignItem) => {
    queueSave(itemsRef.current.map(item => item.id === id ? transform(item) : item))
  }
  const addItem = (item: DesignItem) => {
    if (itemsRef.current.length >= 200) {
      setActionError('Trang đã có 200 vật phẩm. Hãy bỏ bớt vật phẩm trước khi thêm tiếp.')
      return
    }
    setActionError('')
    queueSave([...itemsRef.current, item])
    setSelected(item.id)
  }
  const removeItem = (id: string) => {
    queueSave(itemsRef.current.filter(item => item.id !== id))
    setSelected(null)
  }
  const addPhotoFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return
    if (files.length > 30) { setActionError('Mỗi lần có thể tải lên tối đa 30 ảnh.'); return }
    if (itemsRef.current.length + files.length > 200) { setActionError('Trang đã gần đầy. Hãy bỏ bớt vật phẩm trước khi thêm ảnh.'); return }
    setActionError('')
    const form = new FormData()
    files.forEach(file => form.append('files', file))
    try {
      const created = await api<Photo[]>('/api/couple/photos', { method: 'POST', body: form })
      const additions: DesignPhoto[] = created.map((photo, index) => ({
        id: photo.id, type: 'photo', ...nextPosition(itemsRef.current.length + index),
        rotation: (index % 2 ? 3 : -3), size: 22, note: '', frameId: frameChoiceRef.current,
      }))
      queueSave([...itemsRef.current, ...additions])
      setSelected(additions[0]?.id ?? null)
      await onReload()
      onNotify(`Đã thêm ${created.length} ảnh vào trang.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không tải được ảnh lên.')
    }
  }
  const addNote = () => {
    const note: DesignNote = { id: makeId('note'), type: 'note', ...nextPosition(itemsRef.current.length), rotation: -2, width: 270, title: '', text: '' }
    addItem(note)
  }
  const addText = () => {
    const text: DesignText = { id: makeId('text'), type: 'text', ...nextPosition(itemsRef.current.length), rotation: 0, width: 280, text: '', fontFamily: 'literata', fontSize: 30, color: '#254f55', align: 'center', bold: false, italic: false, letterSpacing: 0, lineHeight: 1.35 }
    addItem(text)
    setTextEditorOpen(true)
  }
  const addSticker = (emoji: string) => {
    const sticker: DesignSticker = { id: makeId('sticker'), type: 'sticker', emoji, ...nextPosition(itemsRef.current.length), rotation: itemsRef.current.length % 2 ? 7 : -6, size: 54 }
    addItem(sticker)
  }
  const submitMusic = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    let url: URL
    try { url = new URL(musicUrl.trim()) } catch { setActionError('Hãy dán một liên kết bài hát hợp lệ.'); return }
    if (url.protocol !== 'https:') { setActionError('Liên kết nhạc cần bắt đầu bằng https://.'); return }
    const music: DesignMusic = { id: makeId('music'), type: 'music', ...nextPosition(itemsRef.current.length), rotation: 2, url: url.toString(), title: musicTitle.trim() || providerName(url.toString()), style: musicStyle }
    addItem(music)
    setMusicUrl(''); setMusicTitle(''); setMusicStyle('record'); setMusicDialog(false); setActionError('')
  }
  const addLoveCounter = () => {
    setItemPicker(false)
    if (!data.couple.relationshipStartDate) { setDialog('settings'); onNotify('Hãy cài ngày bắt đầu yêu trong phần Cài đặt trước.'); return }
    const existing = itemsRef.current.find(item => item.type === 'counter')
    if (existing) { setSelected(existing.id); return }
    addItem({ id: 'love-counter', type: 'counter', ...nextPosition(itemsRef.current.length), rotation: -1 })
  }
  const addGift = () => {
    setItemPicker(false)
    addItem({ id: makeId('gift'), type: 'gift', ...nextPosition(itemsRef.current.length), rotation: 2 })
  }
  const addMap = () => {
    setStickerPicker(false)
    setItemPicker(false)
    if (!mapAvailable) {
      if (!mapSticker?.owned) {
        setDialog('shop')
        onNotify('Sticker Bản đồ kỉ niệm là vật phẩm trả phí trong cửa hàng.')
      } else {
        setDialog('settings')
        onNotify('Hãy bật sticker Bản đồ và ghim một địa điểm trong Cài đặt.')
      }
      return
    }
    const existing = itemsRef.current.find(item => item.type === 'map')
    if (existing) { setSelected(existing.id); return }
    addItem({ id: 'memory-map', type: 'map', ...nextPosition(itemsRef.current.length), rotation: -2 } as DesignMap)
  }
  const openPhotoFramePicker = (target: 'upload' | 'selected') => {
    const photo = target === 'selected' ? itemsRef.current.find(item => item.id === selected && item.type === 'photo') : null
    const initialFrame = photo?.type === 'photo' ? photo.frameId || 'polaroid' : 'polaroid'
    setFrameTarget(target)
    setFrameChoice(initialFrame)
    frameChoiceRef.current = initialFrame
    setPhotoFrameDialog(true)
  }
  const choosePhotoFrame = (frameId: string) => {
    setFrameChoice(frameId)
    frameChoiceRef.current = frameId
    if (frameTarget === 'selected' && selected) {
      updateItem(selected, item => item.type === 'photo' ? { ...item, frameId } : item)
      setPhotoFrameDialog(false)
      return
    }
    setPhotoFrameDialog(false)
    photoInput.current?.click()
  }
  const chooseGiftPhoto = (giftId: string, photoId: string) => {
    updateItem(giftId, item => item.type === 'gift' ? { ...item, photoId } : item)
    setGiftDialog(null)
  }
  const beginDrag = (event: ReactPointerEvent<HTMLElement>, item: DesignItem) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('[data-no-drag]')) return
    event.preventDefault()
    event.stopPropagation()
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* Some touch browsers do not expose pointer capture. */ }
    drag.current = { id: item.id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: item.x, originY: item.y, moved: false }
    ignoreClick.current = false
    setSelected(item.id)
  }
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current
    const bounds = stage.current?.getBoundingClientRect()
    if (!current || current.pointerId !== event.pointerId || !bounds) return
    const dx = event.clientX - current.startX
    const dy = event.clientY - current.startY
    if (Math.abs(dx) + Math.abs(dy) > 3) current.moved = true
    if (!current.moved) return
    const x = clamp(current.originX + dx / bounds.width * 100, 2, 98)
    const y = clamp(current.originY + dy / bounds.height * 100, 2, 98)
    updateItem(current.id, item => ({ ...item, x, y }))
  }
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    ignoreClick.current = drag.current.moved
    drag.current = null
    window.setTimeout(() => { ignoreClick.current = false }, 0)
  }
  const beginResize = (event: ReactPointerEvent<HTMLButtonElement>, item: DesignItem, axis: 'x' | 'y') => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const target = event.currentTarget.closest('.canvas-item') as HTMLElement | null
    const baseWidth = target?.offsetWidth
    const baseHeight = target?.offsetHeight
    if (!baseWidth || !baseHeight) return
    const startWidth = baseWidth
    const startHeight = baseHeight
    const startSize = axis === 'x' ? startWidth : startHeight
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* Pointer capture may be unavailable on some browsers. */ }
    resizeDrag.current = {
      id: item.id,
      pointerId: event.pointerId,
      axis,
      startCoordinate: axis === 'x' ? event.clientX : event.clientY,
      startSize,
      startWidth,
      startHeight,
      minWidth: item.type === 'sticker' ? 42 : item.type === 'note' ? 190 : item.type === 'music' ? 180 : item.type === 'map' ? 200 : 120,
      minHeight: item.type === 'sticker' ? 42 : item.type === 'note' ? 180 : item.type === 'music' ? 200 : item.type === 'map' ? 260 : item.type === 'gift' ? 200 : 90,
      itemScale: item.scaleX ?? 1,
    }
    setSelected(item.id)
  }
  const moveResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = resizeDrag.current
    if (!current || current.pointerId !== event.pointerId) return
    const coordinate = current.axis === 'x' ? event.clientX : event.clientY
    const bounds = stage.current?.getBoundingClientRect()
    const minimum = current.axis === 'x' ? current.minWidth : current.minHeight
    const maximum = current.axis === 'x' ? Math.max(minimum, Math.min(1400, (bounds?.width ?? 1440) - 32)) : 1000
    const size = clamp(current.startSize + (coordinate - current.startCoordinate) / current.itemScale, minimum, maximum)
    updateItem(current.id, item => ({ ...item,
      resizeWidth: current.axis === 'x' ? size : current.startWidth,
      resizeHeight: current.axis === 'y' ? size : current.startHeight,
    }))
  }
  const endResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (resizeDrag.current?.pointerId === event.pointerId) resizeDrag.current = null
  }
  const rotateSelected = (degrees: number) => {
    if (!selected) return
    updateItem(selected, item => ({ ...item, rotation: clamp(item.rotation + degrees, -45, 45) }))
  }
  const scaleSelected = (delta: number) => {
    if (!selected) return
    updateItem(selected, item => ({
      ...item,
      scaleX: clamp((item.scaleX ?? 1) + delta, 0.35, 3),
      scaleY: clamp((item.scaleY ?? 1) + delta, 0.35, 3),
    }))
  }
  const moveLayer = (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
    const current = itemsRef.current
    const index = current.findIndex(item => item.id === id)
    if (index < 0 || current.length < 2) return
    const target = direction === 'top' ? current.length - 1 : direction === 'bottom' ? 0 : index + (direction === 'up' ? 1 : -1)
    if (target < 0 || target >= current.length || target === index) return
    const next = [...current]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    queueSave(next)
    setSelected(id)
  }
  const renderResizeHandles = (item: DesignItem) => <>
    <button type="button" className="canvas-resize-handle canvas-resize-width" data-no-drag aria-label="Kéo để chỉnh chiều rộng" title="Kéo để chỉnh chiều rộng" onPointerDown={event => beginResize(event, item, 'x')} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} onClick={event => event.stopPropagation()}>↔</button>
    <button type="button" className="canvas-resize-handle canvas-resize-height" data-no-drag aria-label="Kéo để chỉnh chiều dài" title="Kéo để chỉnh chiều dài" onPointerDown={event => beginResize(event, item, 'y')} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} onClick={event => event.stopPropagation()}>↕</button>
  </>
  const openPhoto = (id: string) => {
    if (ignoreClick.current) return
    const photo = photoLookup.get(id)
    if (photo) setLightbox(photo)
  }
  const canvasHeight = Math.max(typeof window === 'undefined' ? 1100 : window.innerHeight - 86, 1100, Math.ceil(items.length / 4) * 260)
  const selectedItem = items.find(item => item.id === selected)
  const closeSettingsOrShop = () => {
    const refreshWorkspace = dialog === 'shop'
    setDialog(null)
    if (refreshWorkspace) void onReload()
  }

  return <main className="couple-canvas-app">
    <header className="canvas-header">
      <a className="canvas-brand" href="/"><span className="canvas-brand-mark">♡</span><span>Dear Us</span></a>
      <div className="canvas-couple-title"><b>{data.couple.displayName}</b><span>Góc chung của hai bạn</span></div>
      <div className="canvas-header-actions">
        {saveState === 'error' ? <button className="canvas-save-state error" onClick={() => queueSave(itemsRef.current)}>Thử lưu lại</button> : <span className={'canvas-save-state ' + saveState}>{saveState === 'saved' ? 'Đã lưu' : 'Đang lưu…'}</span>}
        {notificationContent}
        <div className="canvas-profile-wrap" ref={menu}>
          <button className="canvas-profile-trigger" aria-expanded={menuOpen} aria-haspopup="menu" onClick={() => setMenuOpen(value => !value)}>
            <span className="canvas-profile-avatar">{data.me.avatarUrl ? <img src={data.me.avatarUrl} alt="" /> : data.me.displayName.trim().charAt(0).toUpperCase()}</span>
            <span className="canvas-profile-name">{data.me.displayName}</span><span className="canvas-profile-chevron">⌄</span>
          </button>
          {menuOpen && <div className="canvas-profile-menu" role="menu">
            <div className="canvas-menu-identities"><b>{data.me.displayName}</b><span>Cùng {data.partner.displayName}</span></div>
            <button role="menuitem" onClick={() => { setMenuOpen(false); setDialog('settings') }}>Cài đặt không gian</button>
            <button role="menuitem" onClick={() => { setMenuOpen(false); setDialog('shop') }}>Sticker và vật phẩm</button>
            {data.me.role === 'ADMIN' && <button role="menuitem" onClick={() => { location.href = '/admin' }}>Quản trị viên</button>}
            <button role="menuitem" className="canvas-menu-logout" onClick={onLogout}>Đăng xuất</button>
          </div>}
        </div>
      </div>
    </header>

    <section className="canvas-scroll-area">
      <div className="canvas-stage" ref={stage} style={{ minHeight: `${canvasHeight}px` }} onPointerDown={event => { if (event.target === event.currentTarget) setSelected(null) }}>
        {items.length === 0 && <div className="canvas-empty-hint"><span>♡</span><p>Dành cho những trái tim biết yêu<br />cùng những tâm hồn lãng mạn.</p><small>Thêm ảnh, lời nhắn hay giai điệu để bắt đầu.</small></div>}
      {items.map((item, layerIndex) => {
          const style = itemStyle(item, layerIndex)
          const isSelected = selected === item.id
          if (item.type === 'photo') {
            const photo = photoLookup.get(item.id)
            if (!photo) return null
            const customFrame = data.items.find(frame => frame.id === item.frameId && frame.featureKey === 'PHOTO_FRAME' && frame.owned)
            const frameClass = photoFrameClass(item.frameId, Boolean(customFrame))
            return <figure key={item.id} className={'canvas-item canvas-photo ' + frameClass + (isSelected ? ' is-selected' : '')} style={photoFrameStyle(style, customFrame)} onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => { if (!ignoreClick.current) setSelected(item.id) }} onDoubleClick={event => { if (!(event.target as HTMLElement).closest('[data-no-drag]')) openPhoto(item.id) }} aria-label={'Ảnh ' + photo.originalName + ' · nhấp một lần để chọn, nhấp đúp để xem lớn'} title="Nhấp một lần để chọn · nhấp đúp để xem ảnh lớn">
              <img src={photo.thumbnailUrl} width={photo.width} height={photo.height} alt={photo.originalName} draggable={false} />
              <textarea data-no-drag className="canvas-photo-caption" aria-label="Ghi chú cho ảnh" value={item.note ?? ''} maxLength={500} onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()} onChange={event => updateItem(item.id, current => current.type === 'photo' ? { ...current, note: event.target.value } : current)} placeholder="Ghi lại điều bạn muốn nhớ…" rows={item.note ? 2 : 1} />
              {customFrame?.assetUrl && <img className="canvas-custom-frame-art" src={customFrame.assetUrl} alt="" aria-hidden="true" />}
              {isSelected && <button data-no-drag className="canvas-item-remove" aria-label="Bỏ ảnh khỏi trang" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); removeItem(item.id) }}>×</button>}
            </figure>
          }
          if (item.type === 'note') return <article key={item.id} className={'canvas-item canvas-note ' + (isSelected ? 'is-selected' : '')} style={style} onClick={() => setSelected(item.id)}>
            <div className="canvas-item-handle canvas-note-drag" onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} aria-label="Kéo để di chuyển" />
            <input data-no-drag value={item.title} maxLength={120} placeholder={isSelected ? 'Một điều muốn nhớ' : ''} aria-label="Tiêu đề ghi chú" onPointerDown={event => event.stopPropagation()} onChange={event => updateItem(item.id, current => current.type === 'note' ? { ...current, title: event.target.value } : current)} />
            <textarea data-no-drag value={item.text} maxLength={3000} rows={4} placeholder={isSelected ? 'Viết vài dòng thật lòng…' : ''} aria-label="Nội dung ghi chú" onPointerDown={event => event.stopPropagation()} onChange={event => updateItem(item.id, current => current.type === 'note' ? { ...current, text: event.target.value } : current)} />
            {isSelected && renderResizeHandles(item)}
          </article>
          if (item.type === 'sticker') return <div key={item.id} className={'canvas-item canvas-sticker ' + (isSelected ? 'is-selected' : '')} style={style} onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => setSelected(item.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setSelected(item.id) }} role="button" tabIndex={0} aria-label={`Sticker ${item.emoji}; kéo để di chuyển`}>
            <span>{item.emoji}</span>{isSelected && <button data-no-drag aria-label="Bỏ sticker" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); removeItem(item.id) }}>×</button>}
            {isSelected && renderResizeHandles(item)}
          </div>
          if (item.type === 'music') return <article key={item.id} className={'canvas-item canvas-music canvas-music-' + (item.style || 'record') + (isSelected ? ' is-selected' : '')} style={style} onClick={() => setSelected(item.id)}>
            <header className="canvas-item-handle" onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><span>♫ GIAI ĐIỆU CỦA HAI BẠN</span>{isSelected && <button data-no-drag aria-label="Bỏ nhạc" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); removeItem(item.id) }}>×</button>}</header>
            <span className="canvas-music-motif" aria-hidden="true">{musicStyles.find(option => option.value === item.style)?.motif || '♫'}</span>
            <b className="canvas-music-title">{item.title || providerName(item.url || '')}</b>{item.url && <MusicPlayer url={item.url} title={item.title || 'Giai điệu của chúng mình'} />}
            {isSelected && renderResizeHandles(item)}
          </article>
          if (item.type === 'map') return <MapCanvasCard key={item.id} item={item} location={data.mapLocation} selected={isSelected} style={style} onSelect={() => setSelected(item.id)} onRemove={() => removeItem(item.id)} onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} resizeHandles={isSelected ? renderResizeHandles(item) : null} />
          if (item.type === 'text') return <article key={item.id} className={'canvas-item canvas-free-text ' + (isSelected ? 'is-selected' : '')} style={style} onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => setSelected(item.id)}>
            <textarea data-no-drag value={item.text} maxLength={5000} rows={3} placeholder={isSelected ? 'Viết điều bạn muốn lưu giữ…' : ''} aria-label="Văn bản trên trang" onPointerDown={event => event.stopPropagation()} onChange={event => updateItem(item.id, current => current.type === 'text' ? { ...current, text: event.target.value } : current)} />
            {isSelected && <button data-no-drag className="canvas-item-remove" aria-label="Bỏ văn bản" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); removeItem(item.id) }}>×</button>}
            {isSelected && renderResizeHandles(item)}
          </article>
          if (item.type === 'counter') return <article key={item.id} className={'canvas-item canvas-love-counter ' + (isSelected ? 'is-selected' : '')} style={style} onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => setSelected(item.id)}>
            <small>NGÀY MÌNH CÓ NHAU</small><strong>{data.couple.relationshipStartDate ? daysTogether(data.couple.relationshipStartDate).toLocaleString('vi-VN') : '♡'}</strong><span>{data.couple.relationshipStartDate ? 'ngày bên nhau' : 'thêm ngày bắt đầu trong cài đặt'}</span>
            {isSelected && renderResizeHandles(item)}
          </article>
          if (item.type === 'gift') {
            const giftPhoto = item.photoId ? photoLookup.get(item.photoId) : undefined
            return <article key={item.id} className={'canvas-item canvas-gift ' + (isSelected ? 'is-selected' : '')} style={style} onPointerDown={event => beginDrag(event, item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onClick={() => { setSelected(item.id); if (giftPhoto) setLightbox(giftPhoto); else setGiftDialog(item.id) }}>
              <span className="canvas-gift-ribbon" aria-hidden="true">♡</span>
              {giftPhoto ? <img src={giftPhoto.thumbnailUrl} alt="Ảnh trong hộp quà" /> : <span className="canvas-gift-box" aria-hidden="true">🎁</span>}
              <small>{giftPhoto ? 'MỞ LẠI KHOẢNH KHẮC' : 'MỘT MÓN QUÀ NHỎ'}</small>
              {isSelected && <button type="button" data-no-drag className="canvas-gift-edit" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); setGiftDialog(item.id) }}>{giftPhoto ? 'Đổi ảnh' : 'Chọn ảnh'}</button>}
              {isSelected && renderResizeHandles(item)}
            </article>
          }
          return null
        })}
      </div>
    </section>

    {selectedItem && <div className="canvas-selection-tools" role="toolbar" aria-label="Công cụ chỉnh vật phẩm">
      <span>Đang chọn {itemLabel(selectedItem)}</span><i />
      <button onClick={() => rotateSelected(-8)} aria-label="Xoay trái">↶</button><button onClick={() => rotateSelected(8)} aria-label="Xoay phải">↷</button>
      <button onClick={() => scaleSelected(-0.1)} aria-label="Thu nhỏ cả chiều rộng và chiều cao" title="Thu nhỏ cả chiều rộng và chiều cao">−</button><button onClick={() => scaleSelected(0.1)} aria-label="Phóng to cả chiều rộng và chiều cao" title="Phóng to cả chiều rộng và chiều cao">＋</button>
      {selectedItem.type === 'photo' && <button className="canvas-tool-text" onClick={() => openPhotoFramePicker('selected')}>Khung</button>}
      {selectedItem.type === 'gift' && <button className="canvas-tool-text" onClick={() => setGiftDialog(selectedItem.id)}>Ảnh trong hộp</button>}
      {selectedItem.type === 'text' && <button className="canvas-tool-text" onClick={() => setTextEditorOpen(value => !value)} aria-expanded={textEditorOpen}>Aa</button>}
      {selectedItem.type === 'music' && <select className="canvas-music-style-select" aria-label="Kiểu khung nhạc" value={selectedItem.style || 'record'} onChange={event => updateItem(selectedItem.id, item => item.type === 'music' ? { ...item, style: event.target.value as MusicStyle } : item)}>{musicStyles.map(style => <option key={style.value} value={style.value}>{style.label}</option>)}</select>}
      <div className="canvas-layer-controls" role="group" aria-label="Xếp lớp">
        <button onClick={() => moveLayer(selectedItem.id, 'up')} aria-label="Lên một lớp" title="Lên một lớp">↑</button>
        <button onClick={() => moveLayer(selectedItem.id, 'down')} aria-label="Xuống một lớp" title="Xuống một lớp">↓</button>
        <button onClick={() => moveLayer(selectedItem.id, 'top')} aria-label="Lên trên cùng" title="Lên trên cùng">⇈</button>
        <button onClick={() => moveLayer(selectedItem.id, 'bottom')} aria-label="Xuống dưới cùng" title="Xuống dưới cùng">⇊</button>
      </div>
      <button className="canvas-tool-delete" onClick={() => removeItem(selectedItem.id)} aria-label="Bỏ khỏi trang">Bỏ</button>
    </div>}

    {selectedItem?.type === 'text' && textEditorOpen && <section className="canvas-text-editor" aria-label="Bộ điều chỉnh chữ">
      <label className="canvas-text-font">Phông chữ<select value={selectedItem.fontFamily} onChange={event => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, fontFamily: event.target.value as TextFontKey } : item)}>{textFonts.map(font => <option key={font.value} value={font.value}>{font.label}</option>)}</select></label>
      <label>Cỡ chữ <output>{selectedItem.fontSize}px</output><input type="range" min="12" max="96" value={selectedItem.fontSize} onChange={event => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, fontSize: Number(event.target.value) } : item)} /></label>
      <label>Màu chữ<input type="color" value={selectedItem.color} onChange={event => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, color: event.target.value } : item)} /></label>
      <div className="canvas-text-button-group"><span>Kiểu chữ</span><div><button className={selectedItem.bold ? 'active' : ''} aria-label="In đậm" onClick={() => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, bold: !item.bold } : item)}><b>B</b></button><button className={selectedItem.italic ? 'active' : ''} aria-label="In nghiêng" onClick={() => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, italic: !item.italic } : item)}><i>I</i></button></div></div>
      <div className="canvas-text-button-group"><span>Căn lề</span><div>{(['left', 'center', 'right'] as const).map(align => <button key={align} className={selectedItem.align === align ? 'active' : ''} aria-label={align === 'left' ? 'Căn trái' : align === 'right' ? 'Căn phải' : 'Căn giữa'} onClick={() => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, align } : item)}>{align === 'left' ? '⇤' : align === 'right' ? '⇥' : '↔'}</button>)}</div></div>
      <label>Khoảng chữ <output>{selectedItem.letterSpacing}px</output><input type="range" min="-1" max="12" step="0.5" value={selectedItem.letterSpacing} onChange={event => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, letterSpacing: Number(event.target.value) } : item)} /></label>
      <label>Giãn dòng <output>{selectedItem.lineHeight.toFixed(1)}</output><input type="range" min="1" max="2.4" step="0.1" value={selectedItem.lineHeight} onChange={event => updateItem(selectedItem.id, item => item.type === 'text' ? { ...item, lineHeight: Number(event.target.value) } : item)} /></label>
    </section>}

    {actionError && <div className="canvas-action-error" role="alert"><span>{actionError}</span><button onClick={() => setActionError('')} aria-label="Đóng thông báo">×</button></div>}
    <input ref={photoInput} className="canvas-visually-hidden" type="file" accept="image/jpeg,image/png" multiple onChange={event => void addPhotoFiles(event)} />
    <div className="canvas-dock-wrap">
      {stickerPicker && <div className="canvas-sticker-picker"><div><b>Chọn sticker</b><button aria-label="Đóng" onClick={() => setStickerPicker(false)}>×</button></div><div className="canvas-sticker-options">{stickerChoices.map(emoji => <button key={emoji} aria-label={'Thêm sticker ' + emoji} onClick={() => addSticker(emoji)}>{emoji}</button>)}</div></div>}
      {itemPicker && <div className="canvas-item-picker"><div><b>Vật phẩm</b><button aria-label="Đóng" onClick={() => setItemPicker(false)}>×</button></div><button onClick={addMap}>⌖ <span><b>Bản đồ kỉ niệm</b><small>{mapAvailable ? 'Ghim nơi hai bạn gặp nhau' : 'Vật phẩm trả phí'}</small></span></button><button onClick={addLoveCounter}>♡ <span><b>Bộ đếm ngày yêu</b><small>Đếm từ ngày bắt đầu yêu</small></span></button><button onClick={addGift}>🎁 <span><b>Hộp quà ảnh</b><small>Giấu một tấm ảnh bên trong</small></span></button></div>}
      <div className="canvas-dock" role="toolbar" aria-label="Thêm vào trang">
        <button onClick={() => openPhotoFramePicker('upload')}><span>▧</span><b>Ảnh</b></button>
        <button onClick={addNote}><span>✎</span><b>Ghi chú</b></button>
        <button onClick={addText}><span>Aa</span><b>Chữ</b></button>
        <button onClick={() => { setActionError(''); setMusicDialog(true) }}><span>♫</span><b>Nhạc</b></button>
        <button className={stickerPicker ? 'active' : ''} onClick={() => { setItemPicker(false); setStickerPicker(value => !value) }}><span>✧</span><b>Sticker</b></button>
        <button className={itemPicker ? 'active' : ''} onClick={() => { setStickerPicker(false); setItemPicker(value => !value) }}><span>🎁</span><b>Vật phẩm</b></button>
      </div>
      <small className="canvas-dock-caption">Kéo vật phẩm để di chuyển · kéo cạnh phải để chỉnh rộng, cạnh dưới để chỉnh dài</small>
    </div>

    {photoFrameDialog && <div className="canvas-modal-shade" onClick={() => setPhotoFrameDialog(false)}><section className="canvas-modal canvas-frame-dialog" role="dialog" aria-modal="true" aria-labelledby="canvas-frame-heading" onClick={event => event.stopPropagation()}>
      <button className="canvas-modal-close" aria-label="Đóng" onClick={() => setPhotoFrameDialog(false)}>×</button><span className="canvas-eyebrow">MỘT KHUNG NHỎ CHO KHOẢNH KHẮC</span><h2 id="canvas-frame-heading">{frameTarget === 'selected' ? 'Đổi khung ảnh' : 'Chọn khung ảnh'}</h2><p>{frameTarget === 'selected' ? 'Chọn khung mới cho tấm ảnh này.' : 'Chọn khung trước, rồi chọn ảnh từ thiết bị.'}</p>
      <div className="canvas-frame-grid">{photoFramePresets.map(frame => <button key={frame.id} className={frameChoice === frame.id ? 'selected' : ''} onClick={() => choosePhotoFrame(frame.id)}><span className={'canvas-frame-preview canvas-photo-frame-' + frame.id}><i>♡</i></span><b>{frame.label}</b><small>{frame.detail}</small></button>)}{ownedFrames.map(frame => <button key={frame.id} className={frameChoice === frame.id ? 'selected' : ''} onClick={() => choosePhotoFrame(frame.id)}><span className="canvas-frame-preview canvas-photo-frame-custom" style={photoFrameStyle({}, frame)}>{frame.assetUrl && <img src={frame.assetUrl} alt="" />}</span><b>{frame.name}</b><small>Khung đã sở hữu</small></button>)}</div>
      <div className="canvas-modal-actions"><button className="canvas-secondary-button" onClick={() => { setPhotoFrameDialog(false); setDialog('shop') }}>Mua thêm khung</button><button className="canvas-primary-button" onClick={() => choosePhotoFrame(frameChoice)}>{frameTarget === 'selected' ? 'Đổi khung' : 'Chọn ảnh tiếp'}</button></div>
    </section></div>}

    {musicDialog && <div className="canvas-modal-shade" onClick={() => setMusicDialog(false)}><section className="canvas-modal canvas-music-dialog" role="dialog" aria-modal="true" aria-labelledby="canvas-music-heading" onClick={event => event.stopPropagation()}>
      <button className="canvas-modal-close" aria-label="Đóng" onClick={() => setMusicDialog(false)}>×</button><span className="canvas-eyebrow">GIAI ĐIỆU CỦA HAI BẠN</span><h2 id="canvas-music-heading">Thêm một bài hát</h2><p>Chọn phong cách cho thẻ nhạc, rồi dán link YouTube hoặc Spotify.</p>
      <div className="canvas-music-style-options">{musicStyles.map(style => <button key={style.value} className={musicStyle === style.value ? 'selected' : ''} onClick={() => setMusicStyle(style.value)}><span>{style.motif}</span><b>{style.label}</b></button>)}</div>
      <form onSubmit={submitMusic}><label>Liên kết bài hát<input type="url" required value={musicUrl} onChange={event => setMusicUrl(event.target.value)} placeholder="https://open.spotify.com/..." /></label><label>Tên hiển thị <small>không bắt buộc</small><input value={musicTitle} onChange={event => setMusicTitle(event.target.value)} maxLength={120} placeholder="Bài hát của chúng mình" /></label>{actionError && <div className="form-error">{actionError}</div>}<div className="canvas-modal-actions"><button type="button" className="canvas-secondary-button" onClick={() => setMusicDialog(false)}>Để sau</button><button className="canvas-primary-button" type="submit">Đặt lên trang</button></div></form>
    </section></div>}

    {giftDialog && <div className="canvas-modal-shade" onClick={() => setGiftDialog(null)}><section className="canvas-modal canvas-gift-dialog" role="dialog" aria-modal="true" aria-labelledby="canvas-gift-heading" onClick={event => event.stopPropagation()}><button className="canvas-modal-close" aria-label="Đóng" onClick={() => setGiftDialog(null)}>×</button><span className="canvas-eyebrow">HỘP QUÀ NHỎ</span><h2 id="canvas-gift-heading">Chọn một tấm ảnh để cất</h2>{data.photos.length ? <div className="canvas-gift-photo-grid">{data.photos.map(photo => <button key={photo.id} onClick={() => chooseGiftPhoto(giftDialog, photo.id)}><img src={photo.thumbnailUrl} alt={photo.originalName} /><span>{photo.originalName}</span></button>)}</div> : <p>Hãy đăng ảnh lên canvas trước, rồi chọn ảnh đó cho hộp quà.</p>}</section></div>}

    {dialog && <div className="canvas-modal-shade" onClick={closeSettingsOrShop}><section className="canvas-modal canvas-settings-modal" role="dialog" aria-modal="true" aria-label={dialog === 'settings' ? 'Cài đặt không gian' : 'Cửa hàng vật phẩm'} onClick={event => event.stopPropagation()}>
      <header><div><span className="canvas-eyebrow">DEAR US</span><h2>{dialog === 'settings' ? 'Cài đặt không gian' : 'Sticker và vật phẩm'}</h2></div><button className="canvas-modal-close" aria-label="Đóng" onClick={closeSettingsOrShop}>×</button></header>
      <div className="canvas-modal-content">{dialog === 'settings' ? settingsContent(() => setDialog('shop')) : shopContent}</div>
    </section></div>}

    {lightbox && <PhotoLightbox photo={lightbox} onClose={() => setLightbox(null)} />}
  </main>
}

export function PublicCanvas({ data }: { data: PublicWorkspace }) {
  const [lightbox, setLightbox] = useState<Photo | null>(null)
  const items = useMemo(() => data.canvasJson ? parseMemoryLayout(data.canvasJson) : seedCanvas(data), [data.canvasJson, data.memories, data.photos, data.songs, data.mapLocation, data.items])
  const photoLookup = useMemo(() => new Map(data.photos.map(photo => [photo.id, photo])), [data.photos])
  return <main className="couple-canvas-app couple-canvas-public">
    <header className="canvas-header canvas-public-header"><a className="canvas-brand" href="/"><span className="canvas-brand-mark">♡</span><span>Dear Us</span></a><div className="canvas-couple-title"><b>{data.couple.displayName}</b><span>Một trang nhỏ của hai bạn</span></div><span className="public-canvas-label">ĐƯỢC CHIA SẺ BẰNG TÌNH YÊU</span></header>
    <div className="canvas-scroll-area"><div className="canvas-stage canvas-public-stage" style={{ minHeight: `${Math.max(typeof window === 'undefined' ? 1100 : window.innerHeight - 86, 1100, Math.ceil(items.length / 4) * 260)}px` }}>
      {!items.length && <div className="canvas-empty-hint"><span>♡</span><p>Dành cho những trái tim biết yêu<br />cùng những tâm hồn lãng mạn.</p></div>}
      {items.map((item, layerIndex) => {
        const style = itemStyle(item, layerIndex)
        if (item.type === 'photo') {
          const photo = photoLookup.get(item.id)
          const customFrame = data.items.find(frame => frame.id === item.frameId && frame.featureKey === 'PHOTO_FRAME')
          return photo ? <figure key={item.id} className={'canvas-item canvas-photo public-canvas-photo ' + photoFrameClass(item.frameId, Boolean(customFrame))} style={photoFrameStyle(style, customFrame)}><button className="canvas-photo-open" onClick={() => setLightbox(photo)} aria-label={'Mở ảnh ' + photo.originalName}><img src={photo.thumbnailUrl} width={photo.width} height={photo.height} alt={photo.originalName} /></button>{item.note && <figcaption className="canvas-photo-caption-readonly">{item.note}</figcaption>}{customFrame?.assetUrl && <img className="canvas-custom-frame-art" src={customFrame.assetUrl} alt="" aria-hidden="true" />}</figure> : null
        }
        if (item.type === 'note') return item.title || item.text ? <article key={item.id} className="canvas-item canvas-note public-canvas-note" style={style}>{item.title && <b>{item.title}</b>}{item.text && <p>{item.text}</p>}</article> : null
        if (item.type === 'sticker') return <span key={item.id} className="canvas-item canvas-sticker public-canvas-sticker" style={style} aria-hidden="true">{item.emoji}</span>
        if (item.type === 'music') return <article key={item.id} className={'canvas-item canvas-music canvas-music-' + (item.style || 'record') + ' public-canvas-music'} style={style}><span className="canvas-music-motif" aria-hidden="true">{musicStyles.find(option => option.value === item.style)?.motif || '♫'}</span><b className="canvas-music-title">{item.title || providerName(item.url || '')}</b>{item.url && <MusicPlayer url={item.url} title={item.title || 'Giai điệu của chúng mình'} />}</article>
        if (item.type === 'map') return <MapCanvasCard key={item.id} item={item} location={data.mapLocation} selected={false} readOnly style={style} onSelect={() => undefined} onRemove={() => undefined} />
        if (item.type === 'text') return <div key={item.id} className="canvas-item canvas-free-text public-canvas-free-text" style={style}>{item.text}</div>
        if (item.type === 'counter') return <article key={item.id} className="canvas-item canvas-love-counter public-canvas-counter" style={style}><small>NGÀY MÌNH CÓ NHAU</small><strong>{data.couple.relationshipStartDate ? daysTogether(data.couple.relationshipStartDate).toLocaleString('vi-VN') : '♡'}</strong><span>ngày bên nhau</span></article>
        if (item.type === 'gift') {
          const photo = item.photoId ? photoLookup.get(item.photoId) : undefined
          return <article key={item.id} className="canvas-item canvas-gift public-canvas-gift" style={style} onClick={() => photo && setLightbox(photo)}><span className="canvas-gift-ribbon" aria-hidden="true">♡</span>{photo ? <img src={photo.thumbnailUrl} alt="Ảnh trong hộp quà" /> : <span className="canvas-gift-box" aria-hidden="true">🎁</span>}<small>{photo ? 'MỞ LẠI KHOẢNH KHẮC' : 'MỘT MÓN QUÀ NHỎ'}</small></article>
        }
        return null
      })}
    </div></div>
    <footer className="canvas-public-footer"><span>♡</span> Dành cho những trái tim biết yêu cùng những tâm hồn lãng mạn</footer>
    {lightbox && <PhotoLightbox photo={lightbox} onClose={() => setLightbox(null)} />}
  </main>
}

function MapCanvasCard({ item, location, selected, readOnly = false, style, onSelect, onRemove, onPointerDown, onPointerMove, onPointerUp, resizeHandles }: {
  item: DesignMap; location: PublicWorkspace['mapLocation'] | Workspace['mapLocation']; selected: boolean; readOnly?: boolean
  style: CanvasItemStyle
  onSelect: () => void; onRemove: () => void; onPointerDown?: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerMove?: (event: ReactPointerEvent<HTMLElement>) => void; onPointerUp?: (event: ReactPointerEvent<HTMLElement>) => void; resizeHandles?: ReactNode
}) {
  if (!location) return null
  return <article className={'canvas-item canvas-map ' + (selected ? 'is-selected' : '') + (readOnly ? ' public-canvas-map' : '')} style={style} onClick={onSelect}>
    <header className={readOnly ? '' : 'canvas-item-handle'} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}><span>⌖ MỘT NƠI MÌNH MUỐN NHỚ</span>{selected && !readOnly && <button data-no-drag aria-label="Bỏ bản đồ" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); onRemove() }}>×</button>}</header>
    <div className="canvas-map-preview"><iframe src={mapEmbedUrl(location.latitude, location.longitude)} title={'Bản đồ ' + location.label} loading="lazy" referrerPolicy="no-referrer" tabIndex={-1} /></div><strong>{location.label}</strong><small>{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</small>{resizeHandles}
  </article>
}

function MusicPlayer({ url, title }: { url: string; title: string }) {
  const embed = songEmbedUrl(url)
  return embed ? <iframe className="canvas-music-player" src={embed} title={title} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /> : <a className="canvas-music-link" href={url} target="_blank" rel="noreferrer">Mở bài hát ↗</a>
}

function PhotoLightbox({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose])
  return <div className="canvas-lightbox" onClick={onClose} role="presentation"><button className="canvas-lightbox-close" aria-label="Đóng ảnh" onClick={onClose}>×</button><figure onClick={event => event.stopPropagation()}><img src={photo.contentUrl} width={photo.width} height={photo.height} alt={photo.originalName} /><figcaption>{photo.originalName}</figcaption></figure></div>
}

function seedCanvas(data: Workspace | PublicWorkspace): DesignItem[] {
  const seeded: SeedItem[] = []
  const seen = new Set<string>()
  for (const memory of data.memories) {
    for (const id of memory.photoIds ?? []) {
      if (seen.has(id)) continue
      seen.add(id)
      const saved = parseMemoryLayout(memory.layoutJson).find((item): item is DesignPhoto => item.type === 'photo' && item.id === id)
      seeded.push({ id, type: 'photo', rotation: saved?.rotation ?? (seeded.length % 2 ? 3 : -3), size: saved?.size ?? 22, note: saved?.note ?? '', frameId: saved?.frameId || 'polaroid' })
    }
    const text = [memory.body, memory.location ? '⌖ ' + memory.location : '', new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(memory.happenedOn + 'T00:00:00'))].filter(Boolean).join('\n')
    seeded.push({ id: 'legacy-note-' + memory.id, type: 'note', rotation: -2, width: 270, title: memory.title, text })
    if (memory.songUrl) seeded.push({ id: 'legacy-music-' + memory.id, type: 'music', rotation: 1, url: memory.songUrl, title: memory.title })
  }
  for (const photo of data.photos) {
    if (seen.has(photo.id)) continue
    seen.add(photo.id)
    seeded.push({ id: photo.id, type: 'photo', rotation: seeded.length % 2 ? 3 : -3, size: 22, note: '', frameId: 'polaroid' })
  }
  const musicUrls = new Set(seeded.flatMap(item => item.type === 'music' && item.url ? [item.url] : []))
  for (const song of data.songs) if (!musicUrls.has(song.url)) seeded.push({ id: 'legacy-song-' + song.id, type: 'music', rotation: 2, url: song.url, title: song.title })
  if (data.mapLocation && data.items.some(item => item.featureKey === 'MEMORY_MAP' && item.applied)) seeded.push({ id: 'memory-map', type: 'map', rotation: -2 })
  const rows = Math.max(1, Math.ceil(seeded.length / 4))
  return seeded.slice(0, 200).map((item, index) => ({ ...item, x: 13 + (index % 4) * 24, y: rows === 1 ? 48 : 15 + Math.floor(index / 4) * (70 / (rows - 1)) })) as DesignItem[]
}

function itemStyle(item: DesignItem, layerIndex: number): CanvasItemStyle {
  const base: CanvasItemStyle = { left: `${item.x}%`, top: `${item.y}%`, zIndex: layerIndex + 1, transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scaleX ?? 1})`, '--item-rotation': `${item.rotation}deg`, '--photo-size': item.type === 'photo' ? `${item.size}%` : '22%' }
  if (item.type === 'photo') return base
  const resizedBox: CSSProperties = item.resizeWidth || item.resizeHeight ? { boxSizing: 'border-box' } : {}
  const resizedHeight: CSSProperties = item.resizeHeight ? { height: `${item.resizeHeight}px`, minHeight: `${item.resizeHeight}px` } : {}
  const width = (defaultWidth: number) => `min(${item.resizeWidth ?? defaultWidth}px, calc(100vw - 40px))`
  if (item.type === 'note' || item.type === 'text') return { ...base, ...resizedBox, ...resizedHeight, width: width(item.width), ...(item.type === 'text' ? { fontFamily: textFontCss(item.fontFamily), fontSize: `${item.fontSize}px`, color: item.color, textAlign: item.align, fontWeight: item.bold ? 700 : 400, fontStyle: item.italic ? 'italic' : 'normal', letterSpacing: `${item.letterSpacing}px`, lineHeight: item.lineHeight } : {}) }
  if (item.type === 'sticker') return { ...base, ...resizedBox, ...resizedHeight, ...(item.resizeWidth ? { width: width(42) } : {}), fontSize: `${item.size}px` }
  return { ...base, ...resizedBox, ...resizedHeight, ...(item.resizeWidth ? { width: width(item.type === 'music' ? 315 : item.type === 'map' ? 340 : item.type === 'gift' ? 168 : 210) } : {}) }
}

function photoFrameClass(frameId: string | undefined, isCustom: boolean) {
  if (isCustom) return 'canvas-photo-frame-custom'
  const preset = photoFramePresets.some(frame => frame.id === frameId) ? frameId : 'polaroid'
  return `canvas-photo-frame-${preset}`
}

function photoFrameStyle(style: CSSProperties, frame?: StoreItem): CSSProperties {
  return frame ? { ...style, backgroundColor: frame.backgroundColor, borderColor: frame.accentColor } : style
}

function textFontCss(font: TextFontKey) {
  return font === 'be-vietnam' ? '"Be Vietnam Pro", sans-serif' : font === 'georgia' ? 'Georgia, serif' : font === 'cursive' ? 'cursive' : '"Literata", Georgia, serif'
}

function daysTogether(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const start = Date.UTC(year, month - 1, day)
  const today = new Date()
  const current = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.max(1, Math.floor((current - start) / 86_400_000) + 1)
}

function nextPosition(index: number) {
  return { x: 15 + (index * 29) % 70, y: 25 + (index * 37) % 60 }
}
function clamp(value: number, min: number, max: number) { return Math.min(max, Math.max(min, value)) }
function makeId(prefix: string) { return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 9)}` }
function itemLabel(item: DesignItem) { return item.type === 'photo' ? 'ảnh' : item.type === 'note' ? 'ghi chú' : item.type === 'text' ? 'văn bản' : item.type === 'music' ? 'giai điệu' : item.type === 'map' ? 'bản đồ' : item.type === 'counter' ? 'bộ đếm ngày yêu' : item.type === 'gift' ? 'hộp quà ảnh' : 'sticker' }
function providerName(value: string) { try { return new URL(value).hostname.replace(/^www\./, '') } catch { return 'Giai điệu của chúng mình' } }
function songEmbedUrl(value: string): string | null {
  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtu.be') { const id = url.pathname.split('/').filter(Boolean)[0]; return id ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) : null }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]
      return id ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) : null
    }
    if (host === 'open.spotify.com' && /^\/(?:track|album|playlist|episode|show)\/[\w-]+/.test(url.pathname)) return 'https://open.spotify.com/embed' + url.pathname
  } catch { return null }
  return null
}
function mapEmbedUrl(latitude: number, longitude: number) {
  const pad = 0.012
  const bbox = [longitude - pad, latitude - pad, longitude + pad, latitude + pad].map(value => value.toFixed(6)).join(',')
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${latitude},${longitude}`
}
