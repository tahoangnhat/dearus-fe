import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { api, initializeCsrf, type AdminUser, type InvitePreview, type Memory, type NotificationFeed, type PaymentOrder, type Photo, type PublicWorkspace, type Recovery, type Song, type StoreItem, type User, type Workspace } from './api'
import './store.css'
import './notifications.css'

type Tab = 'home' | 'memories' | 'photos' | 'music' | 'shop' | 'settings'
const paths: Record<string, string> = {
  heart: 'M20.8 8.7c0 5.1-8.8 10-8.8 10s-8.8-4.9-8.8-10A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z',
  bell: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  image: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 6h.01M21 15l-5-5L5 21',
  map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
  music: 'M9 18V5l12-2v13M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M19 13a2 2 0 0 0 1-1 2 2 0 0 0-1-1l1-2-2-2-2 1a2 2 0 0 0-1-1l-.5-2h-3L11 7a2 2 0 0 0-1 1L8 7 6 9l1 2a2 2 0 0 0-1 1 2 2 0 0 0 1 1l-1 2 2 2 2-1a2 2 0 0 0 1 1l.5 2h3L15 17a2 2 0 0 0 1-1l2 1 2-2Z',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  sparkle: 'm12 3 2 6 6 3-6 2-2 6-2-6-6-2 6-3 2-6Z',
  link: 'M10 13a5 5 0 0 0 7 .4l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7-.4l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  plus: 'M12 5v14M5 12h14',
  logout: 'M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6',
  edit: 'm4 16.5 9.8-9.8a2.1 2.1 0 0 1 3 3L7 19.5 3 21zM14 6l3 3M12 21h9',
  trash: 'M4 7h16m-12 4v6m4-6v6M9 7V4h6v3m-9 0 1 13h10l1-13',
  play: 'm8 5 11 7-11 7z',
  gift: 'M20 12v9H4v-9m-1-5h18v5H3zM12 7v14m0-14H7.5a2.5 2.5 0 1 1 2.4-3.2L12 7Zm0 0h4.5a2.5 2.5 0 1 0-2.4-3.2L12 7Z',
}
function Icon({ name, size = 17 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
function Brand() { return <a className="brand" href="/"><span className="brand-mark"><Icon name="heart" size={17} /></span><span>Dear Us</span></a> }
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
function countDays(start: string | null) { return start ? Math.max(1, Math.floor((new Date(today()).getTime() - new Date(start + 'T00:00:00').getTime()) / 86400000) + 1) : null }
function dateText(value: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) { return new Intl.DateTimeFormat('vi-VN', options).format(new Date(value + 'T00:00:00')) }
function initials(name: string) { return name.split(/\s+/).map(v => v[0]).join('').slice(0, 2).toUpperCase() }
const tags: Record<string, string> = { travel: 'Đi chơi', date: 'Hẹn hò', little: 'Điều bé xinh', other: 'Khác' }

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [path, setPath] = useState(location.pathname)
  useEffect(() => { const handler = () => setPath(location.pathname); addEventListener('popstate', handler); return () => removeEventListener('popstate', handler) }, [])
  useEffect(() => { initializeCsrf().then(() => api<{ user: User }>('/api/auth/me')).then(x => setUser(x.user)).catch(() => setUser(null)).finally(() => setReady(true)) }, [])
  const pub = path.match(/^\/v\/([^/]+)$/)
  if (pub) return <PublicPage token={decodeURIComponent(pub[1])} />
  const invite = path.match(/^\/invite\/([^/]+)$/)
  if (!ready) return <main className="boot"><Brand /><span>đang mở không gian của bạn…</span></main>
  if (invite) return <InvitePage token={decodeURIComponent(invite[1])} user={user} />
  if (!user) return <AuthPage onAuth={setUser} />
  if ((path === '/admin' || path === '/admin/store') && user.role === 'ADMIN') return path === '/admin/store' ? <AdminStorePage user={user} onLogout={() => setUser(null)} /> : <AdminPage user={user} onLogout={() => setUser(null)} />
  if (!user.paired) return <WaitingRoom user={user} onLogout={() => setUser(null)} />
  return <WorkspaceApp user={user} onLogout={() => setUser(null)} />
}

function AuthPage({ onAuth }: { onAuth: (user: User) => void }) {
  const [register, setRegister] = useState(false); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [showPassword, setShowPassword] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(''); setBusy(true)
    const data = new FormData(e.currentTarget)
    const body = { email: String(data.get('email')), password: String(data.get('password')), displayName: String(data.get('displayName') ?? '') }
    try {
      const response = await api<{ user: User }>('/api/auth/' + (register ? 'register' : 'login'), { method: 'POST', body: JSON.stringify(body) })
      onAuth(response.user); const destination = sessionStorage.getItem('dearus.returnTo') || '/'; sessionStorage.removeItem('dearus.returnTo'); location.href = destination
    } catch (x) { setError(x instanceof Error ? x.message : 'Không thể đăng nhập lúc này.') } finally { setBusy(false) }
  }
  return <main className="auth-layout"><section className="auth-art"><Brand /><span className="eyebrow">MỘT GÓC RIÊNG CHO HAI TA</span><h1>Điều đẹp nhất<br />là có <em>nhau.</em></h1><p className="auth-motto">Dành cho những trái tim biết yêu cùng những tâm hồn lãng mạn.</p><div className="auth-land"><div className="auth-sun" /><span aria-hidden="true" /><i /><b /></div></section><section className="auth-form"><div><span className="section-kicker">{register ? 'BẮT ĐẦU CÂU CHUYỆN CỦA HAI BẠN' : 'CHÀO MỪNG TRỞ LẠI'}</span><h2>{register ? <>Tạo không gian <em>của hai bạn.</em></> : <>Mình lại <em>gặp nhau.</em></>}</h2><p>{register ? 'Chỉ mất một chút để bắt đầu lưu điều đáng nhớ.' : 'Đăng nhập để quay về góc nhỏ của chúng mình.'}</p><form className="form-stack" onSubmit={submit}>{register && <label className="field">Tên hiển thị<input name="displayName" minLength={2} maxLength={80} required placeholder="Tên bạn muốn mọi người gọi" /></label>}<label className="field">Email<input type="email" name="email" autoComplete="email" required placeholder="ban@email.com" /></label><div className="field"><label htmlFor="auth-password">Mật khẩu</label><span className="password-control"><input id="auth-password" type={showPassword ? 'text' : 'password'} name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : 1} maxLength={72} required placeholder={register ? 'Ít nhất 8 kí tự' : 'Nhập mật khẩu'} /><button type="button" className="password-toggle" aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{showPassword && <path d="m4 4 16 16" />}</svg></button></span></div>{error && <div className="form-error">{error}</div>}<button className="button primary full" disabled={busy}>{busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}</button></form><div className="auth-switch">{register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <button onClick={() => { setRegister(!register); setError('') }}>{register ? 'Đăng nhập' : 'Đăng ký'}</button></div><div className="privacy-note"><Icon name="heart" size={13} /> Nội dung riêng tư chỉ dành cho hai bạn.</div></div></section></main>
}

function InvitePage({ token, user }: { token: string; user: User | null }) {
  const [preview, setPreview] = useState<InvitePreview | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { api<InvitePreview>('/api/invitations/' + encodeURIComponent(token) + '/preview').then(setPreview).catch(e => setError(e.message)) }, [token])
  const accept = async () => {
    if (!user) { sessionStorage.setItem('dearus.returnTo', location.pathname); location.href = '/login'; return }
    setBusy(true); setError('')
    try { await api('/api/invitations/' + encodeURIComponent(token) + '/accept', { method: 'POST' }); location.href = '/' }
    catch (e) { setError(e instanceof Error ? e.message : 'Không chấp nhận được lời mời.') } finally { setBusy(false) }
  }
  const decline = async () => { setBusy(true); setError(''); try { await api('/api/invitations/' + encodeURIComponent(token) + '/decline', { method: 'POST' }); location.href = '/' } catch (e) { setError(e instanceof Error ? e.message : 'Không từ chối được lời mời.') } finally { setBusy(false) } }
  return <main className="center-page"><Brand /><section className="center-card"><span className="center-flower"><Icon name="heart" size={19} /></span><span className="section-kicker">MỘT LỜI MỜI DỄ THƯƠNG</span><h1>{preview?.valid ? <>{preview.inviterName} muốn <em>kết nối với bạn.</em></> : <>Lời mời <em>không còn hiệu lực.</em></>}</h1><p>{preview?.message ?? error ?? 'Đang kiểm tra liên kết…'}</p>{error && <div className="form-error">{error}</div>}{preview?.valid && <div className="button-row center-actions"><button className="button primary" onClick={() => void accept()} disabled={busy}>{user ? 'Đồng ý kết nối' : 'Đăng nhập để tiếp tục'}</button><button className="button secondary" onClick={() => void decline()} disabled={busy}>Từ chối</button><a className="button quiet" href="/">Để sau</a></div>}</section></main>
}

function WaitingRoom({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [invite, setInvite] = useState<{ token: string; url: string; expiresAt: string } | null>(null); const [recovery, setRecovery] = useState<Recovery | null>(null)
  const [error, setError] = useState(''); const [copied, setCopied] = useState(false)
  const loadRecovery = () => api<Recovery[]>('/api/recovery/pending').then(r => setRecovery(r[0] ?? null)).catch(() => undefined)
  useEffect(() => { void loadRecovery() }, [])
  const makeInvite = async () => { setError(''); try { const created = await api<{ token: string; url: string; expiresAt: string }>('/api/invitations', { method: 'POST' }); setInvite({ ...created, url: new URL('/invite/' + encodeURIComponent(created.token), window.location.origin).toString() }) } catch (e) { setError(e instanceof Error ? e.message : 'Không tạo được lời mời.') } }
  const cancelInvite = async () => { if (!invite) return; try { await api('/api/invitations/' + encodeURIComponent(invite.token), { method: 'DELETE' }); setInvite(null); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Không hủy được lời mời.') } }
  const decide = async (restore: boolean) => {
    if (!recovery) return
    try { const res = await api<{ recoveryRequired: boolean }>('/api/recovery/' + recovery.id + '/decision', { method: 'POST', body: JSON.stringify({ restore }) }); if (!res.recoveryRequired) location.reload(); else await loadRecovery() }
    catch (e) { setError(e instanceof Error ? e.message : 'Không lưu được lựa chọn.') }
  }
  const copy = async () => { if (!invite) return; try { await navigator.clipboard.writeText(invite.url); setCopied(true); setTimeout(() => setCopied(false), 1700) } catch { setError('Hãy chọn đường dẫn rồi sao chép.') } }
  return <main className="waiting-page"><header><Brand /><button className="text-button" onClick={async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined); onLogout() }}><Icon name="logout" size={15} /> Đăng xuất</button></header><section className="waiting-wrap"><div className="waiting-art"><span aria-hidden="true" /><i /><b /></div><span className="section-kicker">MỘT CÂU CHUYỆN ĐẸP SẮP BẮT ĐẦU</span><h1>Chào {user.displayName},<br />mình <em>đợi người ấy nhé.</em></h1><p>Tạo một lời mời riêng tư rồi gửi cho người bạn muốn cùng lưu giữ kỉ niệm.</p>
    {recovery && <section className="recovery-card"><span className="section-kicker">KHÔNG GIAN CŨ ĐANG CHỜ</span><h2>Khôi phục {recovery.coupleName}?</h2><p>Chỉ khôi phục khi cả hai cùng chọn. Nếu một người chọn không, hai bạn sẽ bắt đầu không gian mới.</p><div className="button-row"><button className="button primary" onClick={() => void decide(true)}>Khôi phục</button><button className="button secondary" onClick={() => void decide(false)}>Bắt đầu mới</button></div><small>{recovery.partnerChoice ? 'Người kia đã chọn khôi phục.' : 'Đang chờ lựa chọn của người kia.'}</small></section>}
    {invite ? <section className="invite-card"><span className="section-kicker">LIÊN KẾT MỜI · HIỆU LỰC 24 GIỜ</span><div className="invite-row"><input readOnly value={invite.url} onFocus={e => e.currentTarget.select()} /><button className="button primary" onClick={() => void copy()}>{copied ? 'Đã sao chép' : 'Sao chép'}</button></div><p>Link hết hạn {new Date(invite.expiresAt).toLocaleString('vi-VN')}. Tạo link mới sẽ vô hiệu link này.</p><div className="invite-actions"><button className="text-button" onClick={() => void makeInvite()}>↻ Tạo liên kết mới</button><button className="text-button danger-text" onClick={() => void cancelInvite()}>Hủy lời mời</button></div></section> : <button className="button primary wait-cta" onClick={() => void makeInvite()}><Icon name="link" /> Mời người ấy</button>}
    {error && <div className="form-error">{error}</div>}<div className="wait-note">✧ Khi cả hai kết nối, không gian riêng sẽ được tạo ngay.</div></section></main>
}

function WorkspaceApp({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [data, setData] = useState<Workspace | null>(null); const [tab, setTab] = useState<Tab>(() => new URLSearchParams(location.search).has('order') ? 'shop' : 'home'); const [busy, setBusy] = useState(true)
  const [error, setError] = useState(''); const [toast, setToast] = useState(''); const [filter, setFilter] = useState('all'); const [year, setYear] = useState('all')
  const [memoryOpen, setMemoryOpen] = useState(false); const [editingMemory, setEditingMemory] = useState<Memory | null>(null); const [songOpen, setSongOpen] = useState(false); const [shareLink, setShareLink] = useState('')
  const notify = (message: string) => { setToast(message); setTimeout(() => setToast(''), 2200) }
  const openNewMemory = () => { setEditingMemory(null); setMemoryOpen(true) }
  const load = async () => { setError(''); try { setData(await api<Workspace>('/api/couple/workspace')) } catch (e) { setError(e instanceof Error ? e.message : 'Không tải được không gian.') } finally { setBusy(false) } }
  useEffect(() => { void load() }, [])
  const signOut = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined); onLogout() }
  if (busy || !data) return <main className="boot"><Brand /><span>{error || 'đang tải không gian của hai bạn…'}</span></main>
  const days = countDays(data.couple.relationshipStartDate)
  const activeTheme = data.items.find(item => item.type === 'THEME' && item.applied)
  const shellStyle = activeTheme ? { '--paper': activeTheme.backgroundColor, '--green': activeTheme.accentColor, fontFamily: activeTheme.fontFamily } as CSSProperties : undefined
  const filtered = data.memories.filter(m => (filter === 'all' || m.category === filter) && (year === 'all' || m.happenedOn.slice(0, 4) === year))
  const photoLookup = new Map(data.photos.map(p => [p.id, p]))
  const nav: { id: Tab; label: string; icon: keyof typeof paths }[] = [{ id: 'home', label: 'Tổng quan', icon: 'home' }, { id: 'memories', label: 'Kỉ niệm', icon: 'heart' }, { id: 'photos', label: 'Thư viện ảnh', icon: 'image' }, { id: 'music', label: 'Nhạc của chúng mình', icon: 'music' }, { id: 'shop', label: 'Vật phẩm', icon: 'gift' }, { id: 'settings', label: 'Cài đặt không gian', icon: 'settings' }]
  const saveMemory = async (form: { title: string; happenedOn: string; body: string; location: string; category: string; tags: string[]; songUrl: string; files: File[] }, existing?: Memory | null) => {
    const photoIds = [...(existing?.photoIds ?? [])]
    if (form.files.length) { const body = new FormData(); form.files.forEach(f => body.append('files', f)); const created = await api<Photo[]>('/api/couple/photos', { method: 'POST', body }); created.forEach(p => photoIds.push(p.id)) }
    const payload = { title: form.title, happenedOn: form.happenedOn, body: form.body || null, location: form.location || null, category: form.category, tags: form.tags, photoIds, songUrl: form.songUrl || null }
    await api('/api/couple/memories' + (existing ? '/' + existing.id : ''), { method: existing ? 'PUT' : 'POST', body: JSON.stringify(payload) })
    setMemoryOpen(false); setEditingMemory(null); await load(); notify(existing ? 'Kỉ niệm đã được cập nhật.' : 'Kỉ niệm đã được cất giữ.')
  }
  const uploadPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []); if (!files.length) return
    const form = new FormData(); files.forEach(file => form.append('files', file))
    try { await api('/api/couple/photos', { method: 'POST', body: form }); await load(); notify('Đã tải lên ' + files.length + ' ảnh, giữ nguyên tỷ lệ.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Không tải được ảnh.') } finally { event.target.value = '' }
  }
  const deletePhoto = async (photo: Photo) => { if (!window.confirm('Xóa ảnh này khỏi album chung?')) return; try { await api('/api/couple/photos/' + photo.id, { method: 'DELETE' }); await load(); notify('Đã xóa ảnh khỏi album.') } catch (e) { setError(e instanceof Error ? e.message : 'Không xóa được ảnh.') } }
  const deleteMemory = async (memory: Memory) => { if (!confirm('Chuyển kỉ niệm này vào thùng rác 14 ngày?')) return; await api('/api/couple/memories/' + memory.id, { method: 'DELETE' }); await load(); notify('Đã chuyển vào thùng rác.') }
  const createSong = async (song: { title: string; artist: string; url: string }) => { await api('/api/couple/songs', { method: 'POST', body: JSON.stringify(song) }); setSongOpen(false); await load(); notify('Đã thêm bài hát vào playlist.') }
  const togglePublic = async (enabled: boolean) => {
    const result = await api<{ url: string | null }>('/api/couple/public', { method: 'PUT', body: JSON.stringify({ enabled }) })
    setShareLink(result.url ?? ''); await load(); notify(enabled ? 'Trang công khai đã bật.' : 'Trang công khai đã tắt.')
  }
  const rotateLink = async () => { const result = await api<{ url: string }>('/api/couple/public/rotate', { method: 'POST' }); setShareLink(result.url); notify('Đã đổi link. Link cũ ngừng hoạt động.') }
  const current = nav.find(n => n.id === tab)?.label
  return <div className="app-shell" style={shellStyle}>
    <aside className="sidebar"><Brand /><small className="nav-label">KHÔNG GIAN</small><nav>{nav.slice(0, 5).map(n => <button key={n.id} className={'nav-item ' + (tab === n.id ? 'active' : '')} onClick={() => setTab(n.id)}><Icon name={n.icon} size={16} /><span>{n.label}</span>{n.id === 'memories' && <small>{String(data.memories.length).padStart(2, '0')}</small>}</button>)}</nav><small className="nav-label nav-space">CỦA CHÚNG MÌNH</small><button className={'nav-item ' + (tab === 'settings' ? 'active' : '')} onClick={() => setTab('settings')}><Icon name="settings" size={16} /> Cài đặt không gian</button><div className="sidebar-space" /><div className="quote-card"><Icon name="sparkle" size={16} /><p>“Những điều nhỏ bé<br />cũng đáng được<br /><em>ghi nhớ thật lâu.</em>”</p><small>— dành cho hai bạn</small></div><button className="account-row" onClick={() => void signOut()}><span className="avatar">{data.me.avatarUrl ? <img src={data.me.avatarUrl} alt="" /> : initials(data.me.displayName)}</span><span><b>{data.me.displayName}</b><small>{data.me.email}</small></span><Icon name="logout" size={14} /></button></aside>
    <main className="main-content"><header className="topbar"><div>Không gian của chúng mình <span>/</span> <b>{current}</b></div><span className={'privacy-pill ' + (data.couple.publicEnabled ? 'public' : '')}><i />{data.couple.publicEnabled ? 'Công khai' : 'Riêng tư'}</span><NotificationBell /></header>{error && <div className="inline-error">{error}<button onClick={() => setError('')}>×</button></div>}
      {tab === 'home' && <><Hero memories={data.memories} /><Decorations items={data.items} /><div className="welcome-row"><div><span className="section-kicker">{new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()}</span><h2>Chào {data.me.displayName.split(/\s+/)[0]}, <em>hôm nay thật đẹp.</em></h2></div><button className="button primary" onClick={openNewMemory}><Icon name="plus" size={15} /> Lưu một kỉ niệm</button></div><div className="stats-row"><Stat icon="calendar" label="Chúng mình đã bên nhau" value={days?.toLocaleString('vi-VN') ?? '—'} unit="ngày" /><Stat icon="sparkle" label="Cột mốc kế tiếp" value={days ? String(Math.ceil(days / 100) * 100 - days) : '—'} unit="ngày nữa" /><Stat icon="heart" label="Khoảnh khắc đã lưu" value={String(data.memories.length).padStart(2, '0')} unit="kỉ niệm" /></div><SectionHeading kicker="NHỮNG MẢNH GHÉP CỦA CHÚNG MÌNH" title={<>Dòng thời gian <em>thương nhớ</em></>} action="Tất cả kỉ niệm" onAction={() => setTab('memories')} /><Filters value={filter} setValue={setFilter} /><div className="memory-grid">{filtered.slice(0, 4).map(m => <MemoryCard key={m.id} memory={m} photos={photoLookup} onDelete={() => void deleteMemory(m)} onEdit={() => { setEditingMemory(m); setMemoryOpen(true) }} />)}</div></>}
      {tab === 'memories' && <><PageHeading kicker="NHỮNG MẢNH GHÉP CỦA CHÚNG MÌNH" title={<>Dòng thời gian <em>thương nhớ</em></>} text="Mỗi khoảnh khắc đều có một câu chuyện riêng." action={<button className="button primary" onClick={openNewMemory}><Icon name="plus" size={15} /> Lưu kỉ niệm</button>} /><Filters value={filter} setValue={setFilter} year={year} setYear={setYear} years={Array.from(new Set(data.memories.map(m => m.happenedOn.slice(0, 4))))} /><div className="memory-grid expanded">{filtered.map(m => <MemoryCard key={m.id} memory={m} photos={photoLookup} onDelete={() => void deleteMemory(m)} onEdit={() => { setEditingMemory(m); setMemoryOpen(true) }} />)}</div>{!filtered.length && <Empty title="Chưa có kỉ niệm nào ở đây" text="Đây là dịp thật xinh để lưu điều gì đó." action={openNewMemory} />}</>}
      {tab === 'photos' && <><PageHeading kicker="NHỮNG ĐIỀU MUỐN NHỚ" title={<>Album <em>ảnh của hai ta</em></>} text="Ảnh giữ nguyên tỷ lệ gốc sau khi nén." action={<label className="button primary upload-label"><Icon name="plus" /> Thêm ảnh<input type="file" accept="image/jpeg,image/png" multiple onChange={uploadPhotos} /></label>} /><div className="album-toolbar">{data.photos.length.toString().padStart(2, '0')} ẢNH <small>Không giới hạn số lượng ảnh</small></div><div className="photo-grid">{data.photos.map(photo => <figure className="photo-tile" key={photo.id}><img src={photo.thumbnailUrl} loading="lazy" alt={photo.originalName} /><figcaption>{photo.originalName}<small>{photo.width} × {photo.height} · {(photo.byteSize / 1024).toFixed(0)} KB</small></figcaption><button className="photo-remove" aria-label="Xóa ảnh" onClick={() => void deletePhoto(photo)}>×</button></figure>)}</div>{!data.photos.length && <Empty title="Album đang chờ khung hình đầu tiên" text="Thêm ảnh muốn giữ lại." />}</>}
      {tab === 'music' && <><PageHeading kicker="GIAI ĐIỆU CỦA HAI TA" title={<>Nhạc <em>của chúng mình</em></>} text="Những bài hát gợi nhớ về một người, một ngày, một nơi." action={<button className="button primary" onClick={() => setSongOpen(true)}><Icon name="plus" /> Thêm bài hát</button>} /><section className="music-feature"><div className="vinyl"><Icon name="music" size={28} /></div><div><small className="section-kicker">PLAYLIST RIÊNG CỦA HAI BẠN</small><h2>Những giai điệu thân quen</h2><p>{data.songs.length} bài hát · YouTube và Spotify</p></div><span className="music-flower">✿</span></section><div className="song-list">{data.songs.map((song, i) => <SongRow key={song.id} song={song} index={i} onDelete={async () => { await api('/api/couple/songs/' + song.id, { method: 'DELETE' }); await load() }} />)}</div><p className="music-note">Spotify có thể chỉ phát đoạn nghe thử với người xem chưa đăng nhập.</p></>}
      {tab === 'shop' && <ShopPage onNotify={notify} />}
      {tab === 'settings' && <Settings data={data} shareLink={shareLink} onSave={async (displayName, relationshipStartDate) => { await api('/api/couple', { method: 'PUT', body: JSON.stringify({ displayName, relationshipStartDate: relationshipStartDate || null }) }); await load(); notify('Đã lưu thay đổi.') }} onToggle={togglePublic} onRotate={rotateLink} onReload={load} onNotify={notify} onOpenShop={() => setTab('shop')} />}
      {user.role === 'ADMIN' && <button className="admin-shortcut" onClick={() => location.href = '/admin'}>Mở quản trị ↗</button>}
    </main><aside className="right-rail"><small>{new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()).toUpperCase()}</small><div className="rail-couple"><div className="couple-avatars"><span className="avatar avatar-l">{initials(data.couple.partnerA.displayName)}</span><span className="avatar avatar-m">{initials(data.couple.partnerB.displayName)}</span></div><h3>{data.couple.partnerA.displayName} <i>&</i> {data.couple.partnerB.displayName}</h3><p>một nơi gọi là nhà</p><div className="ornament">— ✿ —</div><small>BÊN NHAU TỪ {data.couple.relationshipStartDate ? dateText(data.couple.relationshipStartDate, { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', '.') : 'CHƯA THIẾT LẬP'}</small><strong>{days?.toLocaleString('vi-VN') ?? '—'}</strong><span>ngày thương nhau</span></div><div className="rail-upcoming"><span className="section-kicker">SẮP TỚI RỒI ✦</span><h4>Ngày mình gặp nhau</h4><p>Mỗi ngày đều là một cột mốc mới.</p></div><div className="rail-song"><Icon name="music" size={18} /><div><small>PLAYLIST RIÊNG</small><b>{data.songs[0]?.title ?? 'Thêm bài hát đầu tiên'}</b><small>{data.songs[0]?.artist ?? 'Giai điệu của hai bạn'}</small></div><button onClick={() => setTab('music')}>↗</button></div><div className="rail-footer">ĐƯỢC LÀM BẰNG <em><Icon name="heart" size={12} /></em> CHO HAI BẠN</div></aside>
    <nav className="mobile-nav">{nav.filter(n => n.id !== 'music').map(n => <button key={n.id} className={tab === n.id ? 'active' : ''} onClick={() => setTab(n.id)}><Icon name={n.icon} size={16} /><small>{n.id === 'home' ? 'Nhà' : n.id === 'memories' ? 'Kỉ niệm' : n.id === 'photos' ? 'Ảnh' : n.id === 'shop' ? 'Vật phẩm' : 'Cài đặt'}</small></button>)}<button className="mobile-add" onClick={openNewMemory}><Icon name="plus" /></button></nav>
    {memoryOpen && <MemoryDialog initial={editingMemory} onClose={() => { setMemoryOpen(false); setEditingMemory(null) }} onSave={form => saveMemory(form, editingMemory)} />}
    {songOpen && <SongDialog onClose={() => setSongOpen(false)} onSave={createSong} />}
    {toast && <div className="toast">{toast}</div>}
  </div>
}

function Hero({ memories }: { memories: Memory[] }) {
  const stops = [...memories].sort((a, b) => a.happenedOn.localeCompare(b.happenedOn)).slice(-3)
  return <section className="hero">
    <div className="hero-copy"><h1>Hành trình<br /><em>của hai ta.</em></h1><p>Những ngày bình thường cũng trở nên đáng nhớ khi được nối lại.</p></div>
    <div className="hero-picture">
      <h2 className="route-heading">Những điểm dừng gần đây</h2>
      {stops.length ? <div className="route-stops">{stops.map(memory => <article className="route-stop" key={memory.id}><small>{dateText(memory.happenedOn, { day: 'numeric', month: 'short' })}</small><strong>{memory.title}</strong>{memory.location && <span>{memory.location}</span>}</article>)}</div> : <p className="route-empty">Chưa có điểm dừng nào. Hãy lưu kỉ niệm đầu tiên bằng nút bên dưới.</p>}
    </div>
  </section>
}
function Stat({ icon, label, value, unit }: { icon: keyof typeof paths; label: string; value: string; unit: string }) { return <article className="stat"><span><Icon name={icon} size={16} /></span><div><small>{label}</small><b>{value} <i>{unit}</i></b></div><em aria-hidden="true" /></article> }
function SectionHeading({ kicker, title, action, onAction }: { kicker: string; title: ReactNode; action: string; onAction: () => void }) { return <div className="section-heading"><div><small>{kicker}</small><h2>{title}</h2></div><button className="text-link" onClick={onAction}>{action} ↗</button></div> }
function PageHeading({ kicker, title, text, action }: { kicker: string; title: ReactNode; text: string; action: ReactNode }) { return <div className="page-heading"><div><small>{kicker}</small><h1>{title}</h1><p>{text}</p></div>{action}</div> }
function Filters({ value, setValue, year, setYear, years = [] }: { value: string; setValue: (x: string) => void; year?: string; setYear?: (x: string) => void; years?: string[] }) { return <div className="filter-bar">{[['all', 'Tất cả'], ['travel', 'Đi chơi'], ['date', 'Hẹn hò'], ['little', 'Điều bé xinh']].map(([key, label]) => <button key={key} className={value === key ? 'selected' : ''} onClick={() => setValue(key)}>{label}</button>)}<span className="grow" />{setYear && <select value={year} onChange={e => setYear(e.target.value)}><option value="all">Tất cả các năm</option>{years.sort().reverse().map(y => <option key={y}>{y}</option>)}</select>}</div> }
function MemoryCard({ memory, photos, onDelete, onEdit }: { memory: Memory; photos: Map<string, Photo>; onDelete: () => void; onEdit: () => void }) { const photo = memory.photoIds?.map(id => photos.get(id)).find(Boolean); return <article className="memory-card"><div className={'memory-art theme-' + (memory.category || 'little')}>{photo ? <img src={photo.thumbnailUrl} alt="" loading="lazy" /> : <span className="placeholder-flower"><Icon name="image" size={28} /></span>}<small>{dateText(memory.happenedOn)}</small></div><div className="memory-content"><div className="memory-title"><h3>{memory.title}</h3><span>{tags[memory.category] ?? memory.category}</span></div>{memory.body && <p>{memory.body}</p>}<div className="memory-meta"><span><i>{initials(memory.createdByName)}</i> {memory.createdByName}</span><span>{memory.location || dateText(memory.happenedOn, { day: 'numeric', month: 'short' })}</span><button onClick={onEdit} aria-label="Sửa kỉ niệm"><Icon name="edit" size={15} /></button><button onClick={onDelete} aria-label="Xóa kỉ niệm"><Icon name="trash" size={15} /></button></div></div></article> }
function SongRow({ song, index, onDelete }: { song: Song; index: number; onDelete: () => void }) { return <div className="song-row"><span>{String(index + 1).padStart(2, '0')}</span><i><Icon name="music" size={18} /></i><div><b>{song.title}</b><small>{song.artist || 'Chưa rõ nghệ sĩ'}</small></div><a href={song.url} target="_blank" rel="noreferrer" aria-label="Mở bài hát">↗</a><button onClick={onDelete} aria-label="Xóa bài hát"><Icon name="trash" size={15} /></button></div> }
function Empty({ title, text, action }: { title: string; text: string; action?: () => void }) { return <div className="empty"><span><Icon name="plus" size={21} /></span><h3>{title}</h3><p>{text}</p>{action && <button className="button secondary" onClick={action}>Thêm nội dung đầu tiên</button>}</div> }

function Settings({ data, shareLink, onSave, onToggle, onRotate, onReload, onNotify, onOpenShop }: {
  data: Workspace; shareLink: string
  onSave: (name: string, date: string) => Promise<void>; onToggle: (enabled: boolean) => Promise<void>
  onRotate: () => Promise<void>; onReload: () => Promise<void>; onNotify: (s: string) => void; onOpenShop: () => void
}) {
  const [name, setName] = useState(data.couple.displayName); const [date, setDate] = useState(data.couple.relationshipStartDate || '')
  const [profileName, setProfileName] = useState(data.me.displayName); const [avatarUrl, setAvatarUrl] = useState(data.me.avatarUrl || ''); const [birthDate, setBirthDate] = useState(data.me.birthDate || '')
  const [mapLabel, setMapLabel] = useState(data.mapLocation?.label || ''); const [mapLatitude, setMapLatitude] = useState(data.mapLocation ? String(data.mapLocation.latitude) : ''); const [mapLongitude, setMapLongitude] = useState(data.mapLocation ? String(data.mapLocation.longitude) : '')
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [mapError, setMapError] = useState(''); const [confirm, setConfirm] = useState(false)
  useEffect(() => { setName(data.couple.displayName); setDate(data.couple.relationshipStartDate || '') }, [data.couple.displayName, data.couple.relationshipStartDate])
  useEffect(() => { setProfileName(data.me.displayName); setAvatarUrl(data.me.avatarUrl || ''); setBirthDate(data.me.birthDate || '') }, [data.me.displayName, data.me.avatarUrl, data.me.birthDate])
  useEffect(() => { setMapLabel(data.mapLocation?.label || ''); setMapLatitude(data.mapLocation ? String(data.mapLocation.latitude) : ''); setMapLongitude(data.mapLocation ? String(data.mapLocation.longitude) : '') }, [data.mapLocation])
  const save = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { await onSave(name, date) } catch (x) { setError(x instanceof Error ? x.message : 'Không lưu được.') } finally { setBusy(false) } }
  const saveProfile = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { await api('/api/auth/profile', { method: 'PUT', body: JSON.stringify({ displayName: profileName, avatarUrl: avatarUrl || null, birthDate: birthDate || null }) }); await onReload(); onNotify('Đã cập nhật hồ sơ.') } catch (x) { setError(x instanceof Error ? x.message : 'Không lưu được hồ sơ.') } finally { setBusy(false) } }
  const saveMapLocation = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setMapError(''); try { await api('/api/couple/map-location', { method: 'PUT', body: JSON.stringify({ label: mapLabel.trim(), latitude: Number(mapLatitude), longitude: Number(mapLongitude) }) }); await onReload(); onNotify('Đã ghim địa điểm kỉ niệm.') } catch (x) { setMapError(x instanceof Error ? x.message : 'Không lưu được địa điểm.') } finally { setBusy(false) } }
  const clearMapLocation = async () => { if (!window.confirm('Bỏ ghim địa điểm kỉ niệm này?')) return; setBusy(true); setMapError(''); try { await api('/api/couple/map-location', { method: 'DELETE' }); await onReload(); onNotify('Đã bỏ ghim địa điểm.') } catch (x) { setMapError(x instanceof Error ? x.message : 'Không bỏ được địa điểm.') } finally { setBusy(false) } }
  const disconnect = async () => { try { await api('/api/couple/disconnect-requests', { method: 'POST' }); await onReload(); onNotify('Đã gửi yêu cầu. Người kia có 24 giờ để phản hồi.') } catch (x) { setError(x instanceof Error ? x.message : 'Không gửi được yêu cầu.') } }
  const decide = async (id: string, accept: boolean) => { try { await api('/api/couple/disconnect-requests/' + id + '/decision', { method: 'POST', body: JSON.stringify({ accept }) }); await onReload(); if (accept) location.reload(); else onNotify('Đã từ chối yêu cầu.') } catch (x) { setError(x instanceof Error ? x.message : 'Không phản hồi được yêu cầu.') } }
  const deleteAccount = async () => { if (!window.confirm('Xóa tài khoản? Nếu đang ghép đôi, người kia vẫn phải xác nhận kết thúc kết nối.')) return; try { await api('/api/auth/account', { method: 'DELETE' }); location.href = '/' } catch (x) { setError(x instanceof Error ? x.message : 'Không xóa được tài khoản.') } }
  return <><PageHeading kicker="MỌI THỨ VỀ KHÔNG GIAN CỦA HAI TA" title={<>Cài đặt <em>không gian</em></>} text="Chỉnh sửa những điều làm nên thế giới nhỏ này." action={<span />} /><div className="settings-layout"><div className="settings-main">
    <section className="settings-card"><SettingsHead icon="heart" title="Thông tin của chúng mình" text="Hai bạn muốn gọi không gian này là gì?" /><form onSubmit={save}><div className="form-grid"><label className="field">Tên không gian<input value={name} onChange={e => setName(e.target.value)} maxLength={100} required /></label><label className="field">Ngày bắt đầu yêu<input type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} /></label></div>{error && <div className="form-error">{error}</div>}<button className="button secondary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button></form></section>
    <section className="settings-card"><SettingsHead icon="link" title="Trang công khai" text="Chia sẻ một góc nhỏ của hai bạn với mọi người." /><div className="setting-toggle"><div><b>Cho phép xem bằng liên kết</b><p>{data.couple.publicEnabled ? 'Ai có liên kết đều xem được nội dung.' : 'Trang đang riêng tư. Chỉ hai bạn xem được.'}</p></div><button className={'switch ' + (data.couple.publicEnabled ? 'on' : '')} role="switch" aria-checked={data.couple.publicEnabled} disabled={busy} onClick={() => void onToggle(!data.couple.publicEnabled)}><span /></button></div>{shareLink && <div className="share-link-row"><input readOnly value={shareLink} onFocus={e => e.currentTarget.select()} /><button onClick={() => { void navigator.clipboard.writeText(shareLink); onNotify('Đã sao chép liên kết.') }}>Sao chép</button><button onClick={() => void onRotate()} title="Đổi liên kết">↻</button></div>}{data.couple.publicEnabled && !shareLink && <button className="text-link rotate-link" onClick={() => void onRotate()}>↻ Hiện hoặc đổi liên kết công khai</button>}<div className="privacy-note">♡ Khi bật, nội dung hiện có và nội dung thêm về sau sẽ xem được bởi bất kỳ ai có link. Bạn có thể tắt ngay.</div></section>
    <MapStickerSettings data={data} label={mapLabel} setLabel={setMapLabel} latitude={mapLatitude} setLatitude={setMapLatitude} longitude={mapLongitude} setLongitude={setMapLongitude} busy={busy} error={mapError} onSave={saveMapLocation} onClear={() => void clearMapLocation()} onOpenShop={onOpenShop} />
    <section className="settings-card"><SettingsHead icon="image" title="Ảnh và lưu trữ" text={data.photos.length + ' ảnh trong không gian chung.'} /><div className="storage-meter"><span style={{ width: Math.min(100, data.photos.length * 2) + '%' }} /></div><small className="muted">Không giới hạn số lượng ảnh. Máy chủ nén ảnh, giữ nguyên tỷ lệ và không tự cắt.</small></section>
    <section className="settings-card danger-card"><SettingsHead icon="heart" title="Kết nối của hai bạn" text="Rời đi cần được cả hai phía đồng ý." />{data.disconnectRequest ? <div className="disconnect-pending"><p><b>{data.disconnectRequest.requesterName}</b> đã gửi yêu cầu kết thúc.</p><small>Hết hạn {new Date(data.disconnectRequest.expiresAt).toLocaleString('vi-VN')}</small>{data.disconnectRequest.requesterId !== data.me.id ? <div className="button-row"><button className="button danger" onClick={() => void decide(data.disconnectRequest!.id, true)}>Đồng ý kết thúc</button><button className="button secondary" onClick={() => void decide(data.disconnectRequest!.id, false)}>Từ chối</button></div> : <small>Đang chờ người ấy phản hồi.</small>}</div> : <><button className="button danger" onClick={() => setConfirm(true)}>Gửi yêu cầu kết thúc kết nối</button><small className="muted">Yêu cầu tự hết hạn sau 24 giờ nếu người kia chưa phản hồi.</small></>}</section>
    <section className="settings-card"><SettingsHead icon="heart" title="Hồ sơ cá nhân" text="Thông tin hiển thị trong không gian của bạn." /><form onSubmit={saveProfile}><div className="profile-form"><div className="profile-avatar-preview">{avatarUrl ? <img src={avatarUrl} alt="Ảnh đại diện" /> : initials(profileName || data.me.displayName)}</div><div className="form-grid"><label className="field">Tên hiển thị<input value={profileName} onChange={e => setProfileName(e.target.value)} minLength={2} maxLength={80} required /></label><label className="field">Ngày sinh<input type="date" value={birthDate} max={today()} onChange={e => setBirthDate(e.target.value)} /></label><label className="field">Ảnh đại diện (HTTPS)<input type="url" value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} placeholder="https://…" /></label></div></div><button className="button secondary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu hồ sơ'}</button></form></section><section className="settings-card danger-card"><SettingsHead icon="settings" title="Tài khoản" text="Xóa tài khoản cũng được tính là đồng ý hủy kết nối." /><button className="text-link danger-text" onClick={() => void deleteAccount()}>Xóa tài khoản của mình</button></section>
  </div><aside className="settings-aside"><div className="rail-couple"><div className="couple-avatars"><span className="avatar avatar-l">{initials(data.couple.partnerA.displayName)}</span><span className="avatar avatar-m">{initials(data.couple.partnerB.displayName)}</span></div><h3>{data.couple.displayName}</h3><p>Ở bên nhau từ {date ? dateText(date, { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', '.') : 'chưa thiết lập'}</p></div><div className="tip-card"><span>✦ MỘT LỜI NHẮN NHỎ</span><p>Hãy lưu cả những ngày bình thường nhất. Một ngày nào đó, chúng sẽ trở thành điều bạn nhớ nhất.</p></div></aside></div>
    {confirm && <div className="modal-shade"><section className="modal-card confirm-card"><button className="modal-x" onClick={() => setConfirm(false)}>×</button><span className="confirm-heart"><Icon name="heart" size={24} /></span><span className="section-kicker">KẾT NỐI CỦA HAI BẠN</span><h2>Gửi yêu cầu kết thúc?</h2><p>Không gian chỉ kết thúc khi cả hai đồng ý. Người kia có 24 giờ để phản hồi.</p><div className="button-row end"><button className="button quiet" onClick={() => setConfirm(false)}>Ở lại đây</button><button className="button danger" onClick={() => { setConfirm(false); void disconnect() }}>Gửi yêu cầu</button></div></section></div>}
  </>
}
function NotificationBell() {
  const [feed, setFeed] = useState<NotificationFeed | null>(null); const [open, setOpen] = useState(false)
  const load = async () => { try { setFeed(await api<NotificationFeed>('/api/notifications')) } catch { /* Notification access can expire with the session. */ } }
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 30000); return () => window.clearInterval(timer) }, [])
  const markRead = async (id: string) => { await api('/api/notifications/' + id + '/read', { method: 'POST' }).catch(() => undefined); await load() }
  const openNotification = async (id: string, targetUrl: string | null) => { await markRead(id); if (targetUrl) location.href = targetUrl }
  return <div className="notification-wrap"><button className="notification-trigger" onClick={() => { setOpen(!open); if (!open) void load() }} aria-label="Thông báo"><Icon name="bell" size={18} />{Boolean(feed?.unreadCount) && <i>{feed!.unreadCount > 9 ? '9+' : feed!.unreadCount}</i>}</button>{open && <section className="notification-panel"><header><b>Thông báo</b><button onClick={() => { void api('/api/notifications/read-all', { method: 'POST' }).catch(() => undefined).then(load) }}>Đánh dấu đã đọc</button></header>{feed?.notifications.length ? <div className="notification-list">{feed.notifications.map(item => <button className={'notification-row ' + (item.readAt ? '' : 'unread')} key={item.id} onClick={() => void openNotification(item.id, item.targetUrl)}><b>{item.title}</b><span>{item.message}</span><small>{new Date(item.createdAt).toLocaleString('vi-VN')}</small></button>)}</div> : <p>Chưa có thông báo mới.</p>}</section>}</div>
}

function MapStickerSettings({ data, label, setLabel, latitude, setLatitude, longitude, setLongitude, busy, error, onSave, onClear, onOpenShop }: {
  data: Workspace; label: string; setLabel: (value: string) => void; latitude: string; setLatitude: (value: string) => void
  longitude: string; setLongitude: (value: string) => void; busy: boolean; error: string; onSave: (event: FormEvent<HTMLFormElement>) => void
  onClear: () => void; onOpenShop: () => void
}) {
  const [sticker, setSticker] = useState<StoreItem | undefined>(() => data.items.find(item => item.featureKey === 'MEMORY_MAP'))
  useEffect(() => { api<StoreItem[]>('/api/store/items').then(items => setSticker(items.find(item => item.featureKey === 'MEMORY_MAP') ?? data.items.find(item => item.featureKey === 'MEMORY_MAP'))).catch(() => setSticker(data.items.find(item => item.featureKey === 'MEMORY_MAP'))) }, [data.items])
  return <section className="settings-card map-settings-card"><SettingsHead icon="image" title="Bản đồ kỉ niệm" text="Ghim một nơi thật đặc biệt, như nơi hai bạn gặp nhau lần đầu." />
    {!sticker ? <div className="map-lock-note"><span>✧</span><div><b>Sticker bản đồ chưa có trong cửa hàng</b><p>Quản trị viên cần thêm sticker có tính năng “Bản đồ kỉ niệm” trước khi hai bạn có thể ghim vị trí.</p></div></div>
      : !sticker.owned ? <div className="map-lock-note"><span>✧</span><div><b>Sticker trả phí · {sticker.priceVnd.toLocaleString('vi-VN')} ₫</b><p>Mua sticker một lần cho không gian của hai bạn để mở tính năng ghim vị trí thật.</p><button className="button secondary" onClick={onOpenShop}>Đến cửa hàng</button></div></div>
        : !sticker.applied ? <div className="map-lock-note"><span>✧</span><div><b>Sticker đang được cất</b><p>Bật sticker Bản đồ kỉ niệm trong cửa hàng để thêm hoặc hiển thị địa điểm trên trang công khai.</p><button className="button secondary" onClick={onOpenShop}>Mở vật phẩm của hai bạn</button></div></div>
          : <form onSubmit={onSave} className="map-location-form"><div className="map-enabled-note">Sticker bản đồ đang bật. Khi trang công khai được chia sẻ, người có liên kết sẽ thấy vị trí đã ghim.</div><label className="field">Tên địa điểm<input required maxLength={160} value={label} onChange={event => setLabel(event.target.value)} placeholder="Nơi chúng mình gặp nhau lần đầu" /></label><div className="form-grid"><label className="field">Vĩ độ<input required type="number" min="-85" max="85" step="any" value={latitude} onChange={event => setLatitude(event.target.value)} placeholder="21.0285" /></label><label className="field">Kinh độ<input required type="number" min="-180" max="180" step="any" value={longitude} onChange={event => setLongitude(event.target.value)} placeholder="105.8542" /></label></div><small className="muted">Trong Google Maps, nhấn giữ/chọn địa điểm rồi sao chép hai số tọa độ (vĩ độ, kinh độ) vào đây.</small>{error && <div className="form-error">{error}</div>}<div className="button-row"><button className="button secondary" disabled={busy}>{busy ? 'Đang lưu…' : data.mapLocation ? 'Cập nhật vị trí ghim' : 'Ghim địa điểm'}</button>{data.mapLocation && <button type="button" className="button quiet" disabled={busy} onClick={onClear}>Bỏ ghim</button>}</div></form>}
  </section>
}
function SettingsHead({ icon, title, text }: { icon: keyof typeof paths; title: string; text: string }) { return <div className="settings-head"><span><Icon name={icon} size={16} /></span><div><h2>{title}</h2><p>{text}</p></div></div> }

function MemoryDialog({ initial, onClose, onSave }: { initial?: Memory | null; onClose: () => void; onSave: (values: { title: string; happenedOn: string; body: string; location: string; category: string; tags: string[]; songUrl: string; files: File[] }) => Promise<void> }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(''); setBusy(true); const form = new FormData(e.currentTarget)
    const photos = e.currentTarget.querySelector<HTMLInputElement>('input[name="photos"]')?.files
    try { await onSave({ title: String(form.get('title')).trim(), happenedOn: String(form.get('happenedOn')), body: String(form.get('body') || '').trim(), location: String(form.get('location') || '').trim(), category: String(form.get('category')), tags: String(form.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean), songUrl: String(form.get('songUrl') || '').trim(), files: Array.from(photos || []) }) }
    catch (x) { setError(x instanceof Error ? x.message : 'Không lưu được kỉ niệm.') } finally { setBusy(false) }
  }
  return <div className="modal-shade" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section className="modal-card"><button className="modal-x" onClick={onClose}>×</button><span className="section-kicker">MỘT KHOẢNH KHẮC ĐÁNG NHỚ</span><h2>{initial ? <>Sửa một <em>kỉ niệm</em></> : <>Lưu một <em>kỉ niệm</em></>}</h2><p className="muted">Viết lại một chút về ngày này nhé.</p><form className="form-stack" onSubmit={submit}><label className="field">Tên kỉ niệm<input name="title" required maxLength={120} defaultValue={initial?.title ?? ''} placeholder="Ví dụ: Buổi chiều ở tiệm hoa" /></label><div className="form-grid"><label className="field">Ngày diễn ra<input name="happenedOn" type="date" defaultValue={initial?.happenedOn ?? today()} required /></label><label className="field">Thẻ<select name="category" defaultValue={initial?.category ?? 'little'}><option value="little">Điều bé xinh</option><option value="date">Hẹn hò</option><option value="travel">Đi chơi</option><option value="other">Khác</option></select></label></div><div className="form-grid"><label className="field">Địa điểm<input name="location" maxLength={160} defaultValue={initial?.location ?? ''} /></label><label className="field">Thẻ từ khóa<input name="tags" defaultValue={initial?.tags.join(', ') ?? ''} placeholder="biển, sinh nhật…" /></label></div><label className="field">Lời nhắn<textarea name="body" rows={3} maxLength={4000} defaultValue={initial?.body ?? ''} /></label><label className="field">Ảnh <small>JPG/PNG · máy chủ nén, không cắt</small><input name="photos" type="file" accept="image/jpeg,image/png" multiple /></label><label className="field">Link YouTube hoặc Spotify<input name="songUrl" type="url" defaultValue={initial?.songUrl ?? ''} placeholder="https://…" /></label>{error && <div className="form-error">{error}</div>}<div className="button-row end"><button type="button" className="button quiet" onClick={onClose}>Để sau</button><button className="button primary" disabled={busy}>{busy ? 'Đang cất…' : initial ? 'Lưu thay đổi' : 'Cất vào kỉ niệm'}</button></div></form></section></div>
}
function SongDialog({ onClose, onSave }: { onClose: () => void; onSave: (v: { title: string; artist: string; url: string }) => Promise<void> }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = new FormData(e.currentTarget); setError(''); setBusy(true); try { await onSave({ title: String(form.get('title')).trim(), artist: String(form.get('artist')).trim(), url: String(form.get('url')).trim() }) } catch (x) { setError(x instanceof Error ? x.message : 'Không thêm được bài hát.') } finally { setBusy(false) } }
  return <div className="modal-shade" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section className="modal-card modal-small"><button className="modal-x" onClick={onClose}>×</button><span className="section-kicker">GIAI ĐIỆU CỦA HAI TA</span><h2>Thêm bài <em>hát</em></h2><form className="form-stack" onSubmit={submit}><label className="field">Tên bài hát<input name="title" required maxLength={120} /></label><label className="field">Nghệ sĩ<input name="artist" maxLength={120} /></label><label className="field">Link YouTube hoặc Spotify<input name="url" type="url" required /></label>{error && <div className="form-error">{error}</div>}<div className="button-row end"><button type="button" className="button quiet" onClick={onClose}>Để sau</button><button className="button primary" disabled={busy}>{busy ? 'Đang thêm…' : 'Thêm vào playlist ♪'}</button></div></form></section></div>
}

function PublicPage({ token }: { token: string }) {
  const [data, setData] = useState<PublicWorkspace | null>(null); const [error, setError] = useState('')
  useEffect(() => { document.title = 'DearUs — Kỉ niệm của hai bạn'; let meta = document.querySelector('meta[name="robots"]'); if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'robots'); document.head.append(meta) } meta.setAttribute('content', 'noindex, nofollow'); api<PublicWorkspace>('/api/public/' + encodeURIComponent(token)).then(setData).catch(e => setError(e.message)) }, [token])
  if (!data) return <main className="public-shell"><header className="public-top"><Brand /></header>{error ? <div className="unavailable"><Icon name="heart" size={20} /><h1>Liên kết đã khép lại</h1><p>{error}</p><a href="/">Tạo không gian của riêng bạn ↗</a></div> : <div className="boot">đang mở câu chuyện…</div>}</main>
  return <PublicJournal key={token} token={token} data={data} />
}

function PublicJournal({ token, data }: { token: string; data: PublicWorkspace }) {
  const days = countDays(data.couple.relationshipStartDate)
  const activeTheme = data.items.find(item => item.type === 'THEME' && item.applied)
  const style = activeTheme ? { '--paper': activeTheme.backgroundColor, '--green': activeTheme.accentColor, fontFamily: activeTheme.fontFamily } as CSSProperties : undefined
  const mapEnabled = Boolean(data.mapLocation && data.items.some(item => item.featureKey === 'MEMORY_MAP' && item.applied))
  const firstQuote = data.memories.find(memory => memory.body?.trim())
  const photoLookup = new Map(data.photos.map(photo => [photo.id, photo]))
  return <main className="public-journal" style={style}>
    <header className="public-journal-top"><Brand /><span>một cuốn album của {data.couple.displayName}</span></header>
    <Decorations items={data.items} />
    <section className="public-journal-cover">
      <div className="public-cover-copy"><small className="public-overline">DÀNH CHO NHỮNG TRÁI TIM BIẾT YÊU</small><h1>{data.couple.displayName}</h1><p className="public-motto">Dành cho những trái tim biết yêu cùng những tâm hồn lãng mạn.</p>
        {data.couple.relationshipStartDate && <div className="public-days"><span>BÊN NHAU TỪ {dateText(data.couple.relationshipStartDate, { day: 'numeric', month: 'long', year: 'numeric' }).toLocaleUpperCase()}</span>{days !== null && <b>{days.toLocaleString('vi-VN')} ngày cùng nhau</b>}</div>}
      </div>
      <div className="public-cover-heart" aria-hidden="true">♡</div>
      <a className="public-scroll-cue" href="#memories">ĐỌC CÂU CHUYỆN <span>↓</span></a>
    </section>
    {firstQuote && <section className="public-letter"><span>✧ MỘT LỜI ĐÃ ĐƯỢC LƯU GIỮ</span><blockquote>{firstQuote.body}</blockquote><small>{firstQuote.title} · {dateText(firstQuote.happenedOn)}</small></section>}
    {data.memories.length > 0 && <section className="public-journal-section" id="memories"><div className="public-section-heading"><small>NHỮNG NGÀY THÀNH KỈ NIỆM</small><h2>Dòng thời gian <em>của chúng mình</em></h2></div><div className="public-timeline">{data.memories.map((memory, index) => { const photo = memory.photoIds.map(id => photoLookup.get(id)).find(Boolean); const songEmbed = memory.songUrl ? songEmbedUrl(memory.songUrl) : null; return <article className="public-memory" key={memory.id}><div className="public-memory-date"><span>{dateText(memory.happenedOn, { day: '2-digit' })}</span><small>{dateText(memory.happenedOn, { month: 'short', year: 'numeric' })}</small></div><div className="public-memory-card"><span className="public-memory-index">{String(index + 1).padStart(2, '0')}</span>{photo && <figure className="public-memory-photo"><img src={photo.thumbnailUrl} width={photo.width} height={photo.height} loading="lazy" alt={photo.originalName} /></figure>}<div className="public-memory-copy"><h3>{memory.title}</h3>{memory.body && <p>{memory.body}</p>}{(memory.location || memory.tags.length > 0) && <div className="public-memory-meta">{memory.location && <span>⌖ {memory.location}</span>}{memory.tags.map(tag => <span key={tag}>#{tag}</span>)}</div>}{memory.songUrl && (songEmbed ? <iframe className="public-memory-player" src={songEmbed} title={'Giai điệu: ' + memory.title} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /> : <a className="public-memory-song-link" href={memory.songUrl} target="_blank" rel="noreferrer">♪ Giai điệu của ngày ấy ↗</a>)}</div></div></article>})}</div></section>}
    {(data.photos.length > 0 || data.songs.length > 0) && <section className="public-journal-section public-scrapbook-section"><div className="public-section-heading"><small>NHỮNG ĐIỀU MUỐN GIỮ THẬT LÂU</small><h2>Album <em>của hai ta</em></h2><p>Kéo những tấm ảnh để xếp chúng theo cách của riêng mình. Chạm vào ảnh để nhìn gần hơn.</p></div><ScrapbookWall token={token} photos={data.photos} songs={data.songs} /></section>}
    {mapEnabled && data.mapLocation && <section className="public-journal-section public-map-section"><div className="public-section-heading"><small>MỘT NƠI MÌNH MUỐN NHỚ</small><h2>Điểm hẹn <em>của hai ta</em></h2></div><PublicMemoryMap location={data.mapLocation} /></section>}
    <footer className="public-journal-footer"><Brand /><span>Được làm bằng ♡ cho hai bạn</span></footer>
  </main>
}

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

function PublicMemoryMap({ location }: { location: { label: string; latitude: number; longitude: number } }) {
  const latitude = location.latitude; const longitude = location.longitude; const pad = 0.012
  const north = Math.min(85, latitude + pad); const south = Math.max(-85, latitude - pad)
  const west = Math.max(-180, longitude - pad); const east = Math.min(180, longitude + pad)
  const bbox = [west, south, east, north].map(value => value.toFixed(6)).join(',')
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${latitude},${longitude}`
  const link = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
  return <article className="public-map-card"><div className="public-map-caption"><span>⌖</span><div><h3>{location.label}</h3><small>{latitude.toFixed(5)}, {longitude.toFixed(5)}</small></div><a href={link} target="_blank" rel="noreferrer">Mở bản đồ ↗</a></div><iframe src={embed} title={'Bản đồ địa điểm: ' + location.label} loading="lazy" referrerPolicy="no-referrer" /><p>Một dấu ghim nhỏ cho nơi hai bạn muốn giữ lại trong câu chuyện này.</p></article>
}

type PhotoPosition = { x: number; y: number; rotation: number }
type DragPhoto = { id: string; pointerId: number; x: number; y: number; originX: number; originY: number; minX: number; maxX: number; minY: number; maxY: number }

function ScrapbookWall({ token, photos, songs }: { token: string; photos: Photo[]; songs: Song[] }) {
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<DragPhoto | null>(null)
  const dragged = useRef(false)
  const [layout, setLayout] = useState<Record<string, PhotoPosition>>(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem('dearus-photo-layout:' + token) || '{}'); return saved && typeof saved === 'object' ? saved as Record<string, PhotoPosition> : {} }
    catch { return {} }
  })
  const [selected, setSelected] = useState<string | null>(null)
  const [raised, setRaised] = useState<string | null>(null)
  const selectedPhoto = photos.find(photo => photo.id === selected)
  const wallHeight = Math.max(520, Math.ceil(photos.length / 3) * 170 + 170)
  useEffect(() => { try { localStorage.setItem('dearus-photo-layout:' + token, JSON.stringify(layout)) } catch { /* Keep the live arrangement when browser storage is unavailable. */ } }, [layout, token])
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelected(null) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const positionFor = (photo: Photo, index: number): PhotoPosition => layout[photo.id] ?? {
    x: 22 + ((index * 31 + 9) % 57),
    y: 27 + ((index * 33 + 3) % 47),
    rotation: ((index % 5) - 2) * 3
  }
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>, photo: Photo, index: number) => {
    if (event.button !== 0) return
    event.preventDefault()
    const position = positionFor(photo, index)
    const bounds = stage.current?.getBoundingClientRect(); const card = event.currentTarget.getBoundingClientRect()
    const minX = bounds?.width ? (card.width / 2 + 8) / bounds.width * 100 : 4
    const minY = bounds?.height ? (card.height / 2 + 8) / bounds.height * 100 : 7
    drag.current = { id: photo.id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, originX: position.x, originY: position.y, minX, maxX: 100 - minX, minY, maxY: 100 - minY }
    dragged.current = false
    setRaised(photo.id)
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = drag.current
    const bounds = stage.current?.getBoundingClientRect()
    if (!active || active.pointerId !== event.pointerId || !bounds?.width || !bounds.height) return
    const dx = event.clientX - active.x; const dy = event.clientY - active.y
    if (Math.abs(dx) + Math.abs(dy) > 5) dragged.current = true
    const currentPhoto = photos.find(photo => photo.id === active.id)
    if (!currentPhoto) return
    setLayout(previous => ({ ...previous, [active.id]: {
      rotation: positionFor(currentPhoto, photos.indexOf(currentPhoto)).rotation,
      x: Math.min(active.maxX, Math.max(active.minX, active.originX + dx / bounds.width * 100)),
      y: Math.min(active.maxY, Math.max(active.minY, active.originY + dy / bounds.height * 100))
    } }))
  }
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => { if (drag.current?.pointerId === event.pointerId) { drag.current = null; if (dragged.current) window.setTimeout(() => { dragged.current = false }, 0) } }
  const openPhoto = (photo: Photo) => { if (dragged.current) { dragged.current = false; return } setSelected(photo.id) }
  return <>
    {photos.length > 0 && <div className="scrapbook-wall" ref={stage} style={{ height: wallHeight }} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} aria-label="Album ảnh có thể kéo thả">
      <span className="wall-note wall-note-one">our little moments</span><span className="wall-note wall-note-two">♡</span>
      {photos.map((photo, index) => { const position = positionFor(photo, index); return <button type="button" className={'wall-photo ' + (raised === photo.id ? 'is-raised' : '')} key={photo.id} style={{ left: position.x + '%', top: position.y + '%', '--photo-rotation': position.rotation + 'deg' } as CSSProperties} onPointerDown={event => onPointerDown(event, photo, index)} onClick={() => openPhoto(photo)} aria-label={'Mở ảnh ' + photo.originalName} title="Kéo để di chuyển · bấm để xem lớn"><span className="wall-photo-image"><img src={photo.thumbnailUrl} width={photo.width} height={photo.height} loading="lazy" alt="" draggable={false} /></span><span className="wall-photo-caption">{photo.originalName}</span></button>})}
      <span className="wall-hint">KÉO ẢNH ĐỂ DI CHUYỂN · CHẠM ĐỂ XEM LỚN</span>
    </div>}
    {songs.length > 0 && <div className="scrapbook-soundtrack" aria-label="Những bài hát trong album">{songs.map((song, index) => { const embed = songEmbedUrl(song.url); return <article className={'wall-song wall-song-' + (index % 3)} key={song.id}><div className="wall-song-label"><span>♪</span><div><small>GIAI ĐIỆU ĐÃ LƯU</small><b>{song.title}</b>{song.artist && <i>{song.artist}</i>}</div><a href={song.url} target="_blank" rel="noreferrer" aria-label={'Mở ' + song.title}>↗</a></div>{embed ? <iframe src={embed} title={song.title} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /> : <a className="public-song-open" href={song.url} target="_blank" rel="noreferrer">Mở giai điệu này ↗</a>}</article>})}</div>}
    {selectedPhoto && <div className="photo-lightbox" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null) }}><section role="dialog" aria-modal="true" aria-label={selectedPhoto.originalName} className="photo-lightbox-card"><button type="button" className="photo-lightbox-close" onClick={() => setSelected(null)} aria-label="Đóng ảnh">×</button><img src={selectedPhoto.contentUrl} width={selectedPhoto.width} height={selectedPhoto.height} alt={selectedPhoto.originalName} /><p>{selectedPhoto.originalName}</p></section></div>}
  </>
}

function AdminPage({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [users, setUsers] = useState<AdminUser[]>([]); const [query, setQuery] = useState(''); const [reason, setReason] = useState(''); const [error, setError] = useState('')
  const load = async () => { try { setUsers(await api<AdminUser[]>('/api/admin/users?q=' + encodeURIComponent(query))) } catch (e) { setError(e instanceof Error ? e.message : 'Không tải được tài khoản.') } }
  useEffect(() => { void load() }, [query])
  const update = async (account: AdminUser) => { if (!reason.trim()) { setError('Nhập lý do trước khi thay đổi trạng thái.'); return } try { await api('/api/admin/users/' + account.id + '/' + (account.locked ? 'unlock' : 'lock'), { method: 'PATCH', body: JSON.stringify({ reason }) }); setReason(''); await load() } catch (e) { setError(e instanceof Error ? e.message : 'Không cập nhật được.') } }
  return <main className="admin-page"><header className="admin-header"><Brand /><span>Quản trị · {user.email}</span><a className="button secondary" href="/admin/store">Quản lý vật phẩm</a><button onClick={async () => { await api('/api/auth/logout', { method: 'POST' }); onLogout() }}>Đăng xuất</button></header><section className="admin-content"><small className="section-kicker">QUẢN TRỊ HỆ THỐNG</small><h1>Tài khoản <em>DearUs</em></h1><p>Admin chỉ thấy thông tin tài khoản; nội dung riêng tư không xuất hiện tại đây.</p><div className="admin-tools"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm theo tên hoặc email" /><input value={reason} onChange={e => setReason(e.target.value)} placeholder="Lý do bắt buộc khi đổi trạng thái" /></div>{error && <div className="form-error">{error}</div>}<div className="admin-table"><div className="admin-row admin-head"><span>TÀI KHOẢN</span><span>TRẠNG THÁI</span><span>NGÀY TẠO</span><span>THAO TÁC</span></div>{users.map(u => <div className="admin-row" key={u.id}><span><b>{u.displayName}</b><small>{u.email}</small></span><span>{u.locked ? 'Bị khóa' : u.coupleId ? 'Couple' : 'Single'}</span><span>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</span><button className={'button ' + (u.locked ? 'secondary' : 'danger')} onClick={() => void update(u)}>{u.locked ? 'Mở khóa' : 'Khóa'}</button></div>)}</div></section></main>
}

function Decorations({ items }: { items: StoreItem[] }) {
  const stickers = items.filter(item => item.type === 'STICKER' && item.applied)
  if (!stickers.length) return null
  return <div className="applied-stickers" aria-label="Sticker đang dùng">{stickers.map(item => <span key={item.id} title={item.name}>{item.assetUrl ? <img src={item.assetUrl} alt={item.name} /> : <Icon name={item.featureKey === 'MEMORY_MAP' ? 'map' : 'sparkle'} size={18} />}</span>)}</div>
}

function ShopPage({ onNotify }: { onNotify: (message: string) => void }) {
  const [items, setItems] = useState<StoreItem[]>([]); const [error, setError] = useState(''); const [busyId, setBusyId] = useState('')
  const [kind, setKind] = useState<'ALL' | 'STICKER' | 'THEME'>('ALL'); const [payment, setPayment] = useState<PaymentOrder | null>(null)
  const orderId = new URLSearchParams(location.search).get('order')
  const load = async () => { try { setItems(await api<StoreItem[]>('/api/store/items')); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Không tải được cửa hàng.') } }
  useEffect(() => { void load() }, [])
  useEffect(() => {
    if (!orderId) return
    let active = true; let attempts = 0
    const check = async () => {
      try { const order = await api<PaymentOrder>('/api/couple/payments/' + orderId); if (!active) return; setPayment(order); if (order.status === 'PAID') await load() }
      catch (e) { if (active) setError(e instanceof Error ? e.message : 'Không kiểm tra được đơn hàng.') }
    }
    void check()
    const timer = window.setInterval(() => { attempts += 1; if (attempts > 18) window.clearInterval(timer); else void check() }, 4000)
    return () => { active = false; window.clearInterval(timer) }
  }, [orderId])
  const act = async (item: StoreItem) => {
    setBusyId(item.id); setError('')
    try {
      if (item.owned) {
        await api('/api/couple/items/' + item.id + '/apply', { method: 'PUT', body: JSON.stringify({ applied: !item.applied }) })
        onNotify(item.applied ? 'Đã cất vật phẩm khỏi trang.' : 'Đã dùng vật phẩm cho không gian này.')
        await load()
      } else if (item.priceVnd === 0) {
        await api('/api/couple/items/' + item.id + '/claim', { method: 'POST' }); onNotify('Đã thêm vật phẩm miễn phí vào không gian.'); await load()
      } else {
        const order = await api<PaymentOrder>('/api/couple/items/' + item.id + '/purchase', { method: 'POST' })
        if (order.checkoutUrl) location.assign(order.checkoutUrl)
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Không xử lý được vật phẩm.') }
    finally { setBusyId('') }
  }
  const visible = items.filter(item => kind === 'ALL' || item.type === kind)
  return <><PageHeading kicker="MỘT CHÚT PHÉP MÀU" title={<>Cửa hàng <em>của hai ta</em></>} text="Vật phẩm đã nhận chỉ gắn với không gian này." action={<span />} />
    {payment && <div className={'payment-result ' + payment.status.toLowerCase()}><b>{payment.status === 'PAID' ? 'Thanh toán thành công ♡' : payment.status === 'PENDING' ? 'Đang chờ payOS xác nhận…' : 'Đơn hàng ' + payment.status.toLowerCase()}</b><span>{payment.amountVnd.toLocaleString('vi-VN')} ₫</span></div>}
    {new URLSearchParams(location.search).get('payment') === 'cancelled' && !payment && <div className="payment-result">Bạn đã quay lại từ trang thanh toán. Đơn hàng chưa được xác nhận.</div>}
    {error && <div className="inline-error">{error}<button onClick={() => setError('')}>×</button></div>}
    <div className="filter-bar shop-filters">{([['ALL', 'Tất cả'], ['STICKER', 'Sticker'], ['THEME', 'Giao diện']] as const).map(([value, label]) => <button key={value} className={kind === value ? 'selected' : ''} onClick={() => setKind(value)}>{label}</button>)}</div>
    {visible.length ? <div className="store-grid">{visible.map(item => <article className={'store-card ' + (item.owned ? 'owned' : '')} key={item.id}>
      <div className="store-preview" style={{ backgroundColor: item.backgroundColor, color: item.accentColor, fontFamily: item.fontFamily }}>{item.assetUrl ? <img src={item.assetUrl} alt={item.name} /> : <span>{item.featureKey === 'MEMORY_MAP' ? <Icon name="map" size={26} /> : item.type === 'STICKER' ? <Icon name="sparkle" size={23} /> : 'Aa'}</span>}<small>{item.featureKey === 'MEMORY_MAP' ? 'BẢN ĐỒ KỈ NIỆM' : item.type === 'STICKER' ? 'STICKER' : 'GIAO DIỆN'}</small></div>
      <div className="store-copy"><h3>{item.name}</h3><p>{item.description || (item.featureKey === 'MEMORY_MAP' ? 'Mở bản đồ và ghim một địa điểm thật lên trang kỉ niệm công khai.' : 'Một món nhỏ dành riêng cho không gian của hai bạn.')}</p><div><b>{item.priceVnd === 0 ? 'Miễn phí' : item.priceVnd.toLocaleString('vi-VN') + ' ₫'}</b>{item.owned && <small>Đã thuộc không gian này</small>}</div><button className={'button ' + (item.applied ? 'secondary' : 'primary')} disabled={busyId === item.id} onClick={() => void act(item)}>{busyId === item.id ? 'Đang xử lý…' : item.owned ? item.applied ? 'Đang sử dụng · Bỏ dùng' : 'Dùng vật phẩm' : item.priceVnd === 0 ? 'Nhận miễn phí' : 'Mua cho không gian'}</button></div>
    </article>)}</div> : <Empty title="Cửa hàng chưa có vật phẩm" text="Admin có thể thêm sticker và giao diện mới." />}
    <small className="muted">Vật phẩm mua một lần thuộc riêng không gian của hai bạn. Nếu khôi phục không gian cũ trong 30 ngày, vật phẩm sẽ trở lại cùng kỉ niệm; sau đó không gian và vật phẩm bị xóa vĩnh viễn.</small>
  </>
}

function AdminStorePage({ user, onLogout }: { user: User; onLogout: () => void }) {
  type ItemForm = { slug: string; name: string; type: 'STICKER' | 'THEME'; featureKey: '' | 'MEMORY_MAP'; description: string; assetUrl: string; backgroundColor: string; accentColor: string; fontFamily: string; priceVnd: string; visible: boolean; displayOrder: string }
  const empty: ItemForm = { slug: '', name: '', type: 'STICKER', featureKey: '', description: '', assetUrl: '', backgroundColor: '#f8f6f0', accentColor: '#385a43', fontFamily: 'Georgia, serif', priceVnd: '0', visible: true, displayOrder: '0' }
  const [items, setItems] = useState<StoreItem[]>([]); const [form, setForm] = useState<ItemForm>(empty); const [editing, setEditing] = useState('')
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const load = async () => { try { setItems(await api<StoreItem[]>('/api/admin/store/items')); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Không tải được cửa hàng.') } }
  useEffect(() => { void load() }, [])
  const edit = (item: StoreItem) => { setEditing(item.id); setForm({ slug: item.slug, name: item.name, type: item.type, featureKey: item.featureKey || '', description: item.description || '', assetUrl: item.assetUrl || '', backgroundColor: item.backgroundColor, accentColor: item.accentColor, fontFamily: item.fontFamily, priceVnd: String(item.priceVnd), visible: item.visible, displayOrder: String(item.displayOrder) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const reset = () => { setEditing(''); setForm({ ...empty }); setError('') }
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('')
    const body = { ...form, featureKey: form.type === 'STICKER' ? form.featureKey || null : null, assetUrl: form.assetUrl.trim() || null, priceVnd: Number(form.priceVnd), displayOrder: Number(form.displayOrder) }
    try { await api('/api/admin/store/items' + (editing ? '/' + editing : ''), { method: editing ? 'PUT' : 'POST', body: JSON.stringify(body) }); reset(); await load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Không lưu được vật phẩm.') } finally { setBusy(false) }
  }
  return <main className="admin-page"><header className="admin-header"><Brand /><span>Quản trị · {user.email}</span><a className="button secondary" href="/admin">Tài khoản</a><button onClick={async () => { await api('/api/auth/logout', { method: 'POST' }); onLogout() }}>Đăng xuất</button></header><section className="admin-content"><small className="section-kicker">QUẢN LÝ CỬA HÀNG</small><h1>Sticker và <em>giao diện</em></h1><p>Vật phẩm đã nhận vẫn dùng được khi ẩn khỏi cửa hàng. Tài sản dùng URL HTTPS hoặc đường dẫn /assets/.</p>
    <form className="settings-card store-admin-form" onSubmit={save}><h2>{editing ? 'Chỉnh sửa vật phẩm' : 'Thêm vật phẩm'}</h2><div className="form-grid"><label className="field">Tên hiển thị<input required maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label className="field">Mã đường dẫn<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="hoa-nho" /></label><label className="field">Loại<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as ItemForm['type'], featureKey: e.target.value === 'STICKER' ? form.featureKey : '' })}><option value="STICKER">Sticker</option><option value="THEME">Giao diện</option></select></label><label className="field">Tính năng sticker<select disabled={form.type !== 'STICKER'} value={form.featureKey} onChange={e => setForm({ ...form, featureKey: e.target.value as ItemForm['featureKey'] })}><option value="">Sticker trang trí</option><option value="MEMORY_MAP">Bản đồ kỉ niệm</option></select></label><label className="field">Giá VND · sticker bản đồ phải trả phí<input type="number" min={form.featureKey === 'MEMORY_MAP' ? '1000' : '0'} max="50000000" step="1000" required value={form.priceVnd} onChange={e => setForm({ ...form, priceVnd: e.target.value })} /></label><label className="field">Ảnh / SVG HTTPS hoặc /assets/<input value={form.assetUrl} onChange={e => setForm({ ...form, assetUrl: e.target.value })} placeholder="https://.../sticker.png" /></label><label className="field">Font giao diện<input value={form.fontFamily} maxLength={100} onChange={e => setForm({ ...form, fontFamily: e.target.value })} /></label><label className="field">Màu nền<input type="color" value={form.backgroundColor} onChange={e => setForm({ ...form, backgroundColor: e.target.value })} /></label><label className="field">Màu nhấn<input type="color" value={form.accentColor} onChange={e => setForm({ ...form, accentColor: e.target.value })} /></label><label className="field">Thứ tự<input type="number" min="0" value={form.displayOrder} onChange={e => setForm({ ...form, displayOrder: e.target.value })} /></label></div><label className="check-line"><input type="checkbox" checked={form.visible} onChange={e => setForm({ ...form, visible: e.target.checked })} /> Hiện trong cửa hàng</label><label className="field">Mô tả<textarea rows={2} maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>{error && <div className="form-error">{error}</div>}<div className="button-row"><button className="button primary" disabled={busy}>{busy ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Thêm vào cửa hàng'}</button>{editing && <button type="button" className="button quiet" onClick={reset}>Hủy sửa</button>}</div></form>
    {error && !items.length && <div className="form-error">{error}</div>}<div className="admin-store-list">{items.map(item => <article className="store-admin-row" key={item.id}><div className="store-admin-preview" style={{ backgroundColor: item.backgroundColor, color: item.accentColor }}>{item.assetUrl ? <img src={item.assetUrl} alt="" /> : item.type === 'STICKER' ? <Icon name="sparkle" size={23} /> : 'Aa'}</div><div><b>{item.name}</b><small>{item.type === 'STICKER' ? 'Sticker' : 'Giao diện'}{item.featureKey === 'MEMORY_MAP' ? ' · Tính năng bản đồ' : ''} · {item.priceVnd ? item.priceVnd.toLocaleString('vi-VN') + ' ₫' : 'Miễn phí'} · {item.visible ? 'Đang hiện' : 'Đã ẩn'}</small></div><button className="button secondary" onClick={() => edit(item)}>Sửa</button></article>)}</div>
  </section></main>
}
