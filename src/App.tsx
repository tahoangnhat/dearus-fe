import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { api, initializeCsrf, type AdminUser, type InvitePreview, type NotificationFeed, type PaymentOrder, type PublicWorkspace, type Recovery, type StoreItem, type User, type Workspace } from './api'
import CoupleCanvas, { PublicCanvas } from './CoupleCanvas'
import './store.css'
import './notifications.css'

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
function dateText(value: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) { return new Intl.DateTimeFormat('vi-VN', options).format(new Date(value + 'T00:00:00')) }
function initials(name: string) { return name.split(/\s+/).map(v => v[0]).join('').slice(0, 2).toUpperCase() }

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
  return <WorkspaceApp onLogout={() => setUser(null)} />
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

function WorkspaceApp({ onLogout }: { onLogout: () => void }) {
  const [data, setData] = useState<Workspace | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [shareLink, setShareLink] = useState('')
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2400) }
  const load = async () => {
    setError('')
    try { setData(await api<Workspace>('/api/couple/workspace')) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được không gian.') }
    finally { setBusy(false) }
  }
  useEffect(() => { void load() }, [])
  const signOut = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined); onLogout() }
  const togglePublic = async (enabled: boolean) => {
    const result = await api<{ url: string | null }>('/api/couple/public', { method: 'PUT', body: JSON.stringify({ enabled }) })
    setShareLink(result.url ?? '')
    await load()
    notify(enabled ? 'Trang chia sẻ đã bật.' : 'Trang chia sẻ đã tắt.')
  }
  const rotateLink = async () => {
    const result = await api<{ url: string }>('/api/couple/public/rotate', { method: 'POST' })
    setShareLink(result.url)
    notify('Đã đổi liên kết chia sẻ.')
  }
  if (busy || !data) return <main className="boot"><Brand /><span>{error || 'đang mở góc chung của hai bạn…'}</span></main>
  const renderSettings = (openShop: () => void) => <Settings data={data} shareLink={shareLink}
    onSave={async (displayName, relationshipStartDate) => {
      await api('/api/couple', { method: 'PUT', body: JSON.stringify({ displayName, relationshipStartDate: relationshipStartDate || null }) })
      await load(); notify('Đã lưu thay đổi.')
    }}
    onToggle={togglePublic} onRotate={rotateLink} onReload={load} onNotify={notify} onOpenShop={openShop} />
  return <><CoupleCanvas data={data} onReload={load} onLogout={() => void signOut()} onNotify={notify}
    settingsContent={renderSettings} shopContent={<ShopPage onNotify={notify} />}
    notificationContent={<NotificationBell />} />{toast && <div className="toast">{toast}</div>}</>
}
function PageHeading({ kicker, title, text, action }: { kicker: string; title: ReactNode; text: string; action: ReactNode }) {
  return <div className="page-heading"><div><small>{kicker}</small><h1>{title}</h1><p>{text}</p></div>{action}</div>
}
function Empty({ title, text }: { title: string; text: string }) { return <div className="empty"><span><Icon name="plus" size={21} /></span><h3>{title}</h3><p>{text}</p></div> }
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

function PublicPage({ token }: { token: string }) {
  const [data, setData] = useState<PublicWorkspace | null>(null); const [error, setError] = useState('')
  useEffect(() => { document.title = 'Dear Us — Góc nhỏ của hai bạn'; let meta = document.querySelector('meta[name="robots"]'); if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'robots'); document.head.append(meta) } meta.setAttribute('content', 'noindex, nofollow'); api<PublicWorkspace>('/api/public/' + encodeURIComponent(token)).then(setData).catch(e => setError(e.message)) }, [token])
  if (!data) return <main className="public-shell"><header className="public-top"><Brand /></header>{error ? <div className="unavailable"><Icon name="heart" size={20} /><h1>Liên kết đã khép lại</h1><p>{error}</p><a href="/">Tạo không gian của riêng bạn ↗</a></div> : <div className="boot">đang mở câu chuyện…</div>}</main>
  return <PublicJournal key={token} data={data} />
}

function PublicJournal({ data }: { data: PublicWorkspace }) { return <PublicCanvas data={data} /> }
function AdminPage({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [users, setUsers] = useState<AdminUser[]>([]); const [query, setQuery] = useState(''); const [reason, setReason] = useState(''); const [error, setError] = useState('')
  const load = async () => { try { setUsers(await api<AdminUser[]>('/api/admin/users?q=' + encodeURIComponent(query))) } catch (e) { setError(e instanceof Error ? e.message : 'Không tải được tài khoản.') } }
  useEffect(() => { void load() }, [query])
  const update = async (account: AdminUser) => { if (!reason.trim()) { setError('Nhập lý do trước khi thay đổi trạng thái.'); return } try { await api('/api/admin/users/' + account.id + '/' + (account.locked ? 'unlock' : 'lock'), { method: 'PATCH', body: JSON.stringify({ reason }) }); setReason(''); await load() } catch (e) { setError(e instanceof Error ? e.message : 'Không cập nhật được.') } }
  return <main className="admin-page"><header className="admin-header"><Brand /><span>Quản trị · {user.email}</span><a className="button secondary" href="/admin/store">Quản lý vật phẩm</a><button onClick={async () => { await api('/api/auth/logout', { method: 'POST' }); onLogout() }}>Đăng xuất</button></header><section className="admin-content"><small className="section-kicker">QUẢN TRỊ HỆ THỐNG</small><h1>Tài khoản <em>DearUs</em></h1><p>Admin chỉ thấy thông tin tài khoản; nội dung riêng tư không xuất hiện tại đây.</p><div className="admin-tools"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm theo tên hoặc email" /><input value={reason} onChange={e => setReason(e.target.value)} placeholder="Lý do bắt buộc khi đổi trạng thái" /></div>{error && <div className="form-error">{error}</div>}<div className="admin-table"><div className="admin-row admin-head"><span>TÀI KHOẢN</span><span>TRẠNG THÁI</span><span>NGÀY TẠO</span><span>THAO TÁC</span></div>{users.map(u => <div className="admin-row" key={u.id}><span><b>{u.displayName}</b><small>{u.email}</small></span><span>{u.locked ? 'Bị khóa' : u.coupleId ? 'Couple' : 'Single'}</span><span>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</span><button className={'button ' + (u.locked ? 'secondary' : 'danger')} onClick={() => void update(u)}>{u.locked ? 'Mở khóa' : 'Khóa'}</button></div>)}</div></section></main>
}

function ShopPage({ onNotify }: { onNotify: (message: string) => void }) {
  const [items, setItems] = useState<StoreItem[]>([]); const [error, setError] = useState(''); const [busyId, setBusyId] = useState('')
  const [kind, setKind] = useState<'ALL' | 'STICKER' | 'THEME' | 'PHOTO_FRAME'>('ALL'); const [payment, setPayment] = useState<PaymentOrder | null>(null)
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
    if (item.featureKey === 'PHOTO_FRAME' && item.owned) { onNotify('Khung đã nằm trong bộ sưu tập. Chọn khung đó khi thêm hoặc chỉnh ảnh.'); return }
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
  const visible = items.filter(item => kind === 'ALL' || (kind === 'PHOTO_FRAME' ? item.featureKey === 'PHOTO_FRAME' : item.type === kind && item.featureKey !== 'PHOTO_FRAME'))
  return <><PageHeading kicker="MỘT CHÚT PHÉP MÀU" title={<>Cửa hàng <em>của hai ta</em></>} text="Vật phẩm đã nhận chỉ gắn với không gian này." action={<span />} />
    {payment && <div className={'payment-result ' + payment.status.toLowerCase()}><b>{payment.status === 'PAID' ? 'Thanh toán thành công ♡' : payment.status === 'PENDING' ? 'Đang chờ payOS xác nhận…' : 'Đơn hàng ' + payment.status.toLowerCase()}</b><span>{payment.amountVnd.toLocaleString('vi-VN')} ₫</span></div>}
    {new URLSearchParams(location.search).get('payment') === 'cancelled' && !payment && <div className="payment-result">Bạn đã quay lại từ trang thanh toán. Đơn hàng chưa được xác nhận.</div>}
    {error && <div className="inline-error">{error}<button onClick={() => setError('')}>×</button></div>}
    <div className="filter-bar shop-filters">{([['ALL', 'Tất cả'], ['PHOTO_FRAME', 'Khung ảnh'], ['STICKER', 'Sticker'], ['THEME', 'Giao diện']] as const).map(([value, label]) => <button key={value} className={kind === value ? 'selected' : ''} onClick={() => setKind(value)}>{label}</button>)}</div>
    {visible.length ? <div className="store-grid">{visible.map(item => <article className={'store-card ' + (item.owned ? 'owned' : '')} key={item.id}>
      <div className="store-preview" style={{ backgroundColor: item.backgroundColor, color: item.accentColor, fontFamily: item.fontFamily }}>{item.assetUrl ? <img src={item.assetUrl} alt={item.name} /> : <span>{item.featureKey === 'MEMORY_MAP' ? <Icon name="map" size={26} /> : item.type === 'STICKER' ? <Icon name="sparkle" size={23} /> : 'Aa'}</span>}<small>{item.featureKey === 'MEMORY_MAP' ? 'BẢN ĐỒ KỈ NIỆM' : item.featureKey === 'PHOTO_FRAME' ? 'KHUNG ẢNH' : item.type === 'STICKER' ? 'STICKER' : 'GIAO DIỆN'}</small></div>
      <div className="store-copy"><h3>{item.name}</h3><p>{item.description || (item.featureKey === 'MEMORY_MAP' ? 'Mở bản đồ và ghim một địa điểm thật lên trang kỉ niệm công khai.' : item.featureKey === 'PHOTO_FRAME' ? 'Khung trang trí dùng cho ảnh trên canvas chung.' : 'Một món nhỏ dành riêng cho không gian của hai bạn.')}</p><div><b>{item.priceVnd === 0 ? 'Miễn phí' : item.priceVnd.toLocaleString('vi-VN') + ' ₫'}</b>{item.owned && <small>Đã thuộc không gian này</small>}</div><button className={'button ' + (item.applied ? 'secondary' : 'primary')} disabled={busyId === item.id || (item.featureKey === 'PHOTO_FRAME' && item.owned)} onClick={() => void act(item)}>{busyId === item.id ? 'Đang xử lý…' : item.featureKey === 'PHOTO_FRAME' && item.owned ? 'Đã sở hữu · dùng khi chọn khung' : item.owned ? item.applied ? 'Đang sử dụng · Bỏ dùng' : 'Dùng vật phẩm' : item.priceVnd === 0 ? 'Nhận miễn phí' : 'Mua cho không gian'}</button></div>
    </article>)}</div> : <Empty title="Cửa hàng chưa có vật phẩm" text="Admin có thể thêm sticker, khung ảnh và giao diện mới." />}
    <small className="muted">Vật phẩm mua một lần thuộc riêng không gian của hai bạn. Nếu khôi phục không gian cũ trong 30 ngày, vật phẩm sẽ trở lại cùng kỉ niệm; sau đó không gian và vật phẩm bị xóa vĩnh viễn.</small>
  </>
}

function AdminStorePage({ user, onLogout }: { user: User; onLogout: () => void }) {
  type ItemForm = { slug: string; name: string; type: 'STICKER' | 'THEME'; featureKey: '' | 'MEMORY_MAP' | 'PHOTO_FRAME'; description: string; assetUrl: string; backgroundColor: string; accentColor: string; fontFamily: string; priceVnd: string; visible: boolean; displayOrder: string }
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
  return <main className="admin-page"><header className="admin-header"><Brand /><span>Quản trị · {user.email}</span><a className="button secondary" href="/admin">Tài khoản</a><button onClick={async () => { await api('/api/auth/logout', { method: 'POST' }); onLogout() }}>Đăng xuất</button></header><section className="admin-content"><small className="section-kicker">QUẢN LÝ CỬA HÀNG</small><h1>Vật phẩm <em>Dear Us</em></h1><p>Admin có thể tạo sticker, khung ảnh bán cho các cặp đôi và giao diện mới. Khung ảnh có thể dùng PNG trong suốt hoặc SVG.</p>
    <form className="settings-card store-admin-form" onSubmit={save}><h2>{editing ? 'Chỉnh sửa vật phẩm' : 'Thêm vật phẩm'}</h2><div className="form-grid"><label className="field">Tên hiển thị<input required maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label className="field">Mã đường dẫn<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="hoa-nho" /></label><label className="field">Loại<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as ItemForm['type'], featureKey: e.target.value === 'STICKER' ? form.featureKey : '' })}><option value="STICKER">Sticker hoặc khung ảnh</option><option value="THEME">Giao diện</option></select></label><label className="field">Phân loại<select disabled={form.type !== 'STICKER'} value={form.featureKey} onChange={e => setForm({ ...form, featureKey: e.target.value as ItemForm['featureKey'] })}><option value="">Sticker trang trí</option><option value="MEMORY_MAP">Bản đồ kỉ niệm</option><option value="PHOTO_FRAME">Khung ảnh</option></select></label><label className="field">Giá VND<input type="number" min={form.featureKey === 'MEMORY_MAP' ? '1000' : '0'} max="50000000" step="1000" required value={form.priceVnd} onChange={e => setForm({ ...form, priceVnd: e.target.value })} /></label><label className="field">Ảnh khung PNG trong suốt / SVG hoặc HTTPS<input value={form.assetUrl} onChange={e => setForm({ ...form, assetUrl: e.target.value })} placeholder="https://.../khung.png" /></label><label className="field">Font giao diện<input value={form.fontFamily} maxLength={100} onChange={e => setForm({ ...form, fontFamily: e.target.value })} /></label><label className="field">Màu nền<input type="color" value={form.backgroundColor} onChange={e => setForm({ ...form, backgroundColor: e.target.value })} /></label><label className="field">Màu nhấn<input type="color" value={form.accentColor} onChange={e => setForm({ ...form, accentColor: e.target.value })} /></label><label className="field">Thứ tự<input type="number" min="0" value={form.displayOrder} onChange={e => setForm({ ...form, displayOrder: e.target.value })} /></label></div><label className="check-line"><input type="checkbox" checked={form.visible} onChange={e => setForm({ ...form, visible: e.target.checked })} /> Hiện trong cửa hàng</label><label className="field">Mô tả<textarea rows={2} maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>{error && <div className="form-error">{error}</div>}<div className="button-row"><button className="button primary" disabled={busy}>{busy ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Thêm vào cửa hàng'}</button>{editing && <button type="button" className="button quiet" onClick={reset}>Hủy sửa</button>}</div></form>
    {error && !items.length && <div className="form-error">{error}</div>}<div className="admin-store-list">{items.map(item => <article className="store-admin-row" key={item.id}><div className="store-admin-preview" style={{ backgroundColor: item.backgroundColor, color: item.accentColor }}>{item.assetUrl ? <img src={item.assetUrl} alt="" /> : item.type === 'STICKER' ? <Icon name="sparkle" size={23} /> : 'Aa'}</div><div><b>{item.name}</b><small>{item.featureKey === 'PHOTO_FRAME' ? 'Khung ảnh' : item.type === 'STICKER' ? 'Sticker' : 'Giao diện'}{item.featureKey === 'MEMORY_MAP' ? ' · Tính năng bản đồ' : ''} · {item.priceVnd ? item.priceVnd.toLocaleString('vi-VN') + ' ₫' : 'Miễn phí'} · {item.visible ? 'Đang hiện' : 'Đã ẩn'}</small></div><button className="button secondary" onClick={() => edit(item)}>Sửa</button></article>)}</div>
  </section></main>
}
