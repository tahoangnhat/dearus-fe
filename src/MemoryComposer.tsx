import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import type { Memory, Photo } from './api'
import { parseMemoryLayout, type DesignMusic, type DesignPhoto, type DesignSticker } from './memory-design'

export type ComposerPhoto = {
  key: string
  photoId?: string
  file?: File
  preview: string
  name: string
  x: number
  y: number
  rotation: number
  size: number
}

export type MemoryComposerValues = {
  title: string
  happenedOn: string
  body: string
  location: string
  category: string
  tags: string[]
  songUrl: string
  photos: ComposerPhoto[]
  stickers: DesignSticker[]
  musicPosition: DesignMusic | null
}

const stickerOptions = [
  ['♡', 'Trái tim'], ['🌷', 'Tulip'], ['✿', 'Hoa nhỏ'], ['🦋', 'Bươm bướm'],
  ['🎀', 'Nơ xinh'], ['☁️', 'Đám mây'], ['🍓', 'Dâu tây'], ['✦', 'Ánh sao'],
  ['🐻', 'Gấu nhỏ'], ['🌙', 'Trăng'], ['🕊️', 'Chim bồ câu'], ['💌', 'Lá thư'],
] as const

type DragState = { pointerId: number; id: string; type: 'photo' | 'sticker' | 'music'; startX: number; startY: number; originX: number; originY: number }

export default function MemoryComposer({ initial, library, onClose, onSave }: {
  initial?: Memory | null
  library: Photo[]
  onClose: () => void
  onSave: (values: MemoryComposerValues) => Promise<void>
}) {
  const photoMap = useMemo(() => new Map(library.map(photo => [photo.id, photo])), [library])
  const layout = useMemo(() => parseMemoryLayout(initial?.layoutJson), [initial?.layoutJson])
  const [title, setTitle] = useState(initial?.title ?? '')
  const [happenedOn, setHappenedOn] = useState(initial?.happenedOn ?? today())
  const [body, setBody] = useState(initial?.body ?? '')
  const [location, setLocation] = useState(initial?.location ?? '')
  const [songUrl, setSongUrl] = useState(initial?.songUrl ?? '')
  const [photos, setPhotos] = useState<ComposerPhoto[]>(() => (initial?.photoIds ?? []).flatMap((id, index) => {
    const photo = photoMap.get(id)
    if (!photo) return []
    const saved = layout.find((item): item is DesignPhoto => item.type === 'photo' && item.id === id)
    return [{ key: id, photoId: id, preview: photo.thumbnailUrl, name: photo.originalName, x: saved?.x ?? 31 + (index % 3) * 23, y: saved?.y ?? 57 + (Math.floor(index / 3) % 2) * 15, rotation: saved?.rotation ?? (index % 2 ? 4 : -4), size: saved?.size ?? 27 }]
  }))
  const [stickers, setStickers] = useState<DesignSticker[]>(() => layout.filter((item): item is DesignSticker => item.type === 'sticker'))
  const savedMusic = layout.find((item): item is DesignMusic => item.type === 'music')
  const [musicPosition, setMusicPosition] = useState<DesignMusic>(savedMusic ?? { id: 'music', type: 'music', x: 72, y: 82, rotation: -2 })
  const [picker, setPicker] = useState<'music' | 'stickers' | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const objectUrls = useRef(new Map<string, string>())
  const drag = useRef<DragState | null>(null)

  useEffect(() => () => { objectUrls.current.forEach(url => URL.revokeObjectURL(url)); objectUrls.current.clear() }, [])

  const addPhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!selectedFiles.length) return
    const newCount = photos.filter(photo => photo.file).length
    if (newCount + selectedFiles.length > 30 || photos.length + selectedFiles.length > 50) {
      setError('Mỗi lượt thêm tối đa 30 ảnh và mỗi kỉ niệm có tối đa 50 ảnh.')
      return
    }
    setError('')
    setPhotos(current => [...current, ...selectedFiles.map((file, index) => {
      const key = `draft-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`
      const preview = URL.createObjectURL(file)
      objectUrls.current.set(key, preview)
      const position = current.length + index
      return { key, file, preview, name: file.name, x: 31 + (position % 3) * 22, y: Math.min(82, 57 + (Math.floor(position / 3) % 2) * 14), rotation: position % 2 ? 4 : -4, size: 27 }
    })])
  }

  const removePhoto = (key: string) => {
    const url = objectUrls.current.get(key)
    if (url) URL.revokeObjectURL(url)
    objectUrls.current.delete(key)
    setPhotos(current => current.filter(photo => photo.key !== key))
    setSelected(current => current === key ? null : current)
  }

  const addSticker = (emoji: string) => {
    if (stickers.length >= 20) {
      setError('Mỗi trang có thể thêm tối đa 20 sticker.')
      return
    }
    setError('')
    const id = `sticker-${crypto.randomUUID?.() ?? Date.now() + Math.random().toString(36).slice(2, 8)}`
    const item: DesignSticker = { id, type: 'sticker', emoji, x: 28 + (stickers.length * 17) % 48, y: 72 - (stickers.length * 11) % 28, rotation: stickers.length % 2 ? 9 : -7, size: 44 }
    setStickers(current => [...current, item])
    setSelected(id)
  }

  const beginDrag = (event: ReactPointerEvent<HTMLElement>, id: string, type: DragState['type'], x: number, y: number) => {
    event.preventDefault()
    event.stopPropagation()
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* Pointer capture is unavailable in some embedded browsers. */ }
    drag.current = { pointerId: event.pointerId, id, type, startX: event.clientX, startY: event.clientY, originX: x, originY: y }
    setSelected(id)
  }

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current
    const bounds = canvas.current?.getBoundingClientRect()
    if (!current || current.pointerId !== event.pointerId || !bounds) return
    const x = Math.min(93, Math.max(7, current.originX + (event.clientX - current.startX) / bounds.width * 100))
    const y = Math.min(92, Math.max(8, current.originY + (event.clientY - current.startY) / bounds.height * 100))
    if (current.type === 'photo') setPhotos(items => items.map(item => item.key === current.id ? { ...item, x, y } : item))
    if (current.type === 'sticker') setStickers(items => items.map(item => item.id === current.id ? { ...item, x, y } : item))
    if (current.type === 'music') setMusicPosition(item => ({ ...item, x, y }))
  }

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onSave({
        title: title.trim(), happenedOn, body: body.trim(), location: location.trim(),
        category: initial?.category ?? 'other', tags: initial?.tags ?? [], songUrl: songUrl.trim(),
        photos, stickers, musicPosition: songUrl.trim() ? musicPosition : null,
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không lưu được kỉ niệm.')
    } finally {
      setBusy(false)
    }
  }

  const provider = (() => { try { return new URL(songUrl).hostname.replace(/^www\./, '') } catch { return 'YouTube hoặc Spotify' } })()

  return <div className="memory-composer-overlay">
    <form className="memory-composer" onSubmit={submit}>
      <header className="composer-topbar">
        <button className="composer-back" type="button" onClick={onClose} disabled={busy} aria-label="Quay lại"><span>←</span><span>Quay lại</span></button>
        <div className="composer-top-title"><span>DEAR US</span><b>{initial ? 'Chỉnh sửa kỉ niệm' : 'Tạo kỉ niệm mới'}</b></div>
        <button className="composer-save" type="submit" disabled={busy || !title.trim()}>{busy ? 'Đang lưu…' : 'Lưu kỉ niệm'}<span aria-hidden="true">↗</span></button>
      </header>

      <div className="composer-layout">
        <section className="composer-controls" aria-label="Thông tin kỉ niệm">
          <div className="composer-intro"><span className="composer-eyebrow">DÀNH CHO HAI BẠN</span><h1>Một câu chuyện<br /><em>theo cách của mình.</em></h1><p>Viết vài dòng, thêm những điều muốn giữ lại. Mọi thứ trên tờ giấy đều có thể kéo đến nơi bạn thích.</p></div>
          <label className="composer-field composer-title-field">Tên kỉ niệm<input value={title} onChange={event => setTitle(event.target.value)} maxLength={120} required placeholder="Ví dụ: Ngày mình gặp nhau" /></label>
          <div className="composer-fields-row">
            <label className="composer-field">Ngày diễn ra<input type="date" value={happenedOn} max={today()} onChange={event => setHappenedOn(event.target.value)} required /></label>
            <label className="composer-field">Địa điểm <span>không bắt buộc</span><input value={location} onChange={event => setLocation(event.target.value)} maxLength={160} placeholder="Nơi mình đã đến" /></label>
          </div>
          <label className="composer-field">Lời nhắn <span>không bắt buộc</span><textarea value={body} onChange={event => setBody(event.target.value)} rows={4} maxLength={4000} placeholder="Điều gì khiến ngày hôm ấy trở nên đặc biệt?" /></label>

          <div className="composer-tools-heading"><div><b>Thêm vào trang</b><span>Chọn thứ bạn muốn lưu cùng câu chuyện</span></div><small>{photos.length + stickers.length + (songUrl ? 1 : 0)} mục</small></div>
          <div className="composer-tools">
            <button type="button" onClick={() => photoInput.current?.click()}><span className="tool-icon tool-photo">▧</span><span>Ảnh<small>{photos.length ? `${photos.length} ảnh` : 'Tải ảnh lên'}</small></span></button>
            <button type="button" aria-expanded={picker === 'music'} onClick={() => setPicker(picker === 'music' ? null : 'music')}><span className="tool-icon tool-music">♫</span><span>Nhạc<small>{songUrl ? 'Đã thêm' : 'Gắn giai điệu'}</small></span></button>
            <button type="button" aria-expanded={picker === 'stickers'} onClick={() => setPicker(picker === 'stickers' ? null : 'stickers')}><span className="tool-icon tool-sticker">✦</span><span>Sticker<small>{stickers.length ? `${stickers.length} sticker` : 'Trang trí trang'}</small></span></button>
            <input ref={photoInput} className="visually-hidden" type="file" accept="image/jpeg,image/png" multiple onChange={addPhotos} />
          </div>

          {picker === 'music' && <section className="composer-picker" aria-label="Thêm nhạc"><div className="picker-heading"><div><b>Gắn một giai điệu</b><span>Dán liên kết YouTube hoặc Spotify</span></div><button type="button" onClick={() => setPicker(null)} aria-label="Đóng">×</button></div><label className="composer-field"><span className="visually-hidden">Liên kết bài hát</span><input type="url" value={songUrl} onChange={event => setSongUrl(event.target.value)} maxLength={500} placeholder="https://open.spotify.com/..." /></label>{songUrl && <button className="picker-remove" type="button" onClick={() => setSongUrl('')}>Bỏ giai điệu này</button>}</section>}
          {picker === 'stickers' && <section className="composer-picker" aria-label="Chọn sticker"><div className="picker-heading"><div><b>Một chút điểm xuyết</b><span>Chạm sticker để đặt lên trang</span></div><button type="button" onClick={() => setPicker(null)} aria-label="Đóng">×</button></div><div className="sticker-picker-grid">{stickerOptions.map(([emoji, label]) => <button type="button" key={label} title={label} aria-label={`Thêm sticker ${label}`} onClick={() => addSticker(emoji)}>{emoji}</button>)}</div><p className="picker-note">Kéo sticker trên trang để sắp xếp theo ý bạn.</p></section>}

          {error && <div className="composer-error" role="alert">{error}</div>}
          <p className="composer-private-note"><span>♡</span> Chỉ hai bạn xem được, trừ khi bật liên kết chia sẻ.</p>
        </section>

        <section className="composer-preview" aria-label="Bản xem trước kỉ niệm">
          <div className="preview-heading"><div><span className="composer-eyebrow">TRANG KỈ NIỆM CỦA HAI BẠN</span><h2>Bản xem trước</h2></div><span className="preview-drag-hint"><span>↔</span> Kéo ảnh và sticker để sắp xếp</span></div>
          <div className="memory-paper" ref={canvas} onPointerDown={() => setSelected(null)}>
            <div className="paper-sprig" aria-hidden="true">❧</div><div className="paper-tape" aria-hidden="true" />
            <div className="paper-copy">
              <span className="paper-label">MỘT NGÀY MÌNH MUỐN NHỚ</span>
              <h2>{title || 'Tên câu chuyện của hai bạn'}</h2>
              <div className="paper-date">{dateLabel(happenedOn)}{location.trim() && <><span>·</span>{location.trim()}</>}</div>
              {body.trim() && <p>{body.trim()}</p>}
            </div>
            {photos.map(photo => <div key={photo.key} role="button" tabIndex={0} aria-label={`Ảnh: ${photo.name}. Kéo để di chuyển.`} className={'composer-photo-element ' + (selected === photo.key ? 'is-selected' : '')} style={{ left: `${photo.x}%`, top: `${photo.y}%`, width: `${photo.size}%`, transform: `translate(-50%, -50%) rotate(${photo.rotation}deg)` }} onPointerDown={event => beginDrag(event, photo.key, 'photo', photo.x, photo.y)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
              <img src={photo.preview} alt={photo.name} draggable={false} /><span className="photo-caption">{photo.name}</span><button type="button" className="element-remove" aria-label="Bỏ ảnh khỏi kỉ niệm" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); removePhoto(photo.key) }}>×</button>
            </div>)}
            {stickers.map(sticker => <div key={sticker.id} role="button" tabIndex={0} aria-label={`Sticker ${sticker.emoji}. Kéo để di chuyển.`} className={'composer-sticker-element ' + (selected === sticker.id ? 'is-selected' : '')} style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, fontSize: `${sticker.size}px`, transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg)` }} onPointerDown={event => beginDrag(event, sticker.id, 'sticker', sticker.x, sticker.y)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
              <span>{sticker.emoji}</span><button type="button" className="element-remove" aria-label="Bỏ sticker" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); setStickers(items => items.filter(item => item.id !== sticker.id)); setSelected(null) }}>×</button>
            </div>)}
            {songUrl.trim() && <div role="button" tabIndex={0} aria-label="Giai điệu. Kéo để di chuyển." className={'composer-music-element ' + (selected === 'music' ? 'is-selected' : '')} style={{ left: `${musicPosition.x}%`, top: `${musicPosition.y}%`, transform: `translate(-50%, -50%) rotate(${musicPosition.rotation}deg)` }} onPointerDown={event => beginDrag(event, 'music', 'music', musicPosition.x, musicPosition.y)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
              <span className="music-note-disc">♫</span><span><small>GIAI ĐIỆU ĐI CÙNG KỈ NIỆM</small><b>{provider}</b></span><button type="button" className="element-remove" aria-label="Bỏ nhạc" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); setSongUrl(''); setSelected(null) }}>×</button>
            </div>}
            {!photos.length && !stickers.length && !songUrl.trim() && <div className="paper-empty"><span>✧</span><b>Trang này là của hai bạn</b><small>Thêm ảnh, nhạc hoặc sticker để bắt đầu.</small></div>}
            <div className="paper-footer"><span>DEAR US</span><span>♡</span><span>GIỮ LẠI ĐIỀU MÌNH THƯƠNG</span></div>
          </div>
          <footer className="preview-footer"><span>✦ Mọi vật phẩm trên trang đều có thể di chuyển.</span><span>{photos.length} ảnh · {stickers.length} sticker{songUrl ? ' · Có nhạc' : ''}</span></footer>
        </section>
      </div>
    </form>
  </div>
}

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function dateLabel(value: string) {
  if (!value) return 'Chọn ngày diễn ra'
  return new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
}
