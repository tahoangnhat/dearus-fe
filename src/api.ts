export type User = { id: string; email: string; displayName: string; avatarUrl: string | null; birthDate: string | null; role: 'USER' | 'ADMIN'; paired: boolean; coupleId: string | null }
export type Partner = { id: string; displayName: string }
export type Couple = { id: string; displayName: string; relationshipStartDate: string | null; publicEnabled: boolean; partnerA: Partner; partnerB: Partner }
export type Memory = { id: string; title: string; happenedOn: string; body: string | null; location: string | null; category: string; tags: string[]; photoIds: string[]; songUrl: string | null; layoutJson: string | null; createdByName: string; createdAt: string; updatedAt: string }
export type Photo = { id: string; originalName: string; width: number; height: number; byteSize: number; contentUrl: string; thumbnailUrl: string; createdAt: string }
export type Song = { id: string; title: string; artist: string | null; url: string; sortOrder: number; createdAt: string }
export type StoreItem = { id: string; slug: string; name: string; type: 'STICKER' | 'THEME'; featureKey: 'MEMORY_MAP' | 'PHOTO_FRAME' | null; description: string | null; assetUrl: string | null; backgroundColor: string; accentColor: string; fontFamily: string; priceVnd: number; visible: boolean; displayOrder: number; owned: boolean; applied: boolean; acquiredAt: string | null }
export type MapLocation = { label: string; latitude: number; longitude: number }
export type PaymentOrder = { id: string; amountVnd: number; status: 'PENDING' | 'PAID' | 'CANCELED' | 'EXPIRED'; checkoutUrl: string | null; expiresAt: string }
export type DisconnectRequest = { id: string; requesterId: string; requesterName: string; status: string; createdAt: string; expiresAt: string; requesterDeletedAccount: boolean }
export type Workspace = { couple: Couple; me: User; partner: User; memories: Memory[]; photos: Photo[]; songs: Song[]; items: StoreItem[]; disconnectRequest: DisconnectRequest | null; mapLocation: MapLocation | null; canvasJson: string | null }
export type PublicWorkspace = { couple: Couple; memories: Memory[]; photos: Photo[]; songs: Song[]; items: StoreItem[]; mapLocation: MapLocation | null; canvasJson: string | null }
export type InvitePreview = { inviterName: string; expiresAt: string | null; valid: boolean; message: string }
export type Recovery = { id: string; coupleName: string; expiresAt: string; myChoice: boolean | null; partnerChoice: boolean | null }
export type AdminUser = { id: string; email: string; displayName: string; role: string; locked: boolean; coupleId: string | null; createdAt: string }
export type Notification = { id: string; type: string; title: string; message: string; targetUrl: string | null; createdAt: string; readAt: string | null }
export type NotificationFeed = { notifications: Notification[]; unreadCount: number }
let csrfToken = ''
export async function initializeCsrf() {
  const response = await fetch('/api/auth/csrf', { credentials: 'include' })
  if (!response.ok) throw new Error('Không thể khởi tạo phiên bảo mật.')
  csrfToken = ((await response.json()) as { token: string }).token
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()
  const headers = new Headers(options.headers)
  if (options.body != null && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (!csrfToken) await initializeCsrf()
    headers.set('X-DEARUS-XSRF', csrfToken)
  }
  const response = await fetch(path, { ...options, method, headers, credentials: 'include' })
  if (response.status === 204) return undefined as T
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 403 && payload?.code === 'csrf_invalid') await initializeCsrf().catch(() => undefined)
    throw new Error(payload?.message ?? 'Yêu cầu thất bại (' + response.status + ').')
  }
  return payload as T
}
