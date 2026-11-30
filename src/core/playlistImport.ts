import { LIST_IDS } from '@/config/constant'
import { addListMusics, createList } from '@/core/list'
import { getListDetail, getListDetailAll } from '@/core/songlist'
import settingState from '@/store/setting/state'
import { deduplicationList, formatPlayTime, sizeFormate, toNewMusicInfo } from '@/utils'
import musicSdk, { findMusic } from '@/utils/musicSdk'
import { httpFetch } from '@/utils/request'

export type NativePlatformId = LX.OnlineSource // 'kw' | 'kg' | 'tx' | 'wy' | 'mg'
export type ExternalPlatformId = 'qishui' | 'bodian' | 'applemusic' | 'spotify'
export type PlaylistPlatformId = 'auto' | NativePlatformId | ExternalPlatformId
export type ResolvedPlatformId = NativePlatformId | ExternalPlatformId | 'text'
export type MatchTargetSource = 'auto' | LX.OnlineSource
export type TextLineOrder = 'title_artist' | 'artist_title'

export interface ParsedExternalTrack {
  name: string
  singer: string
  albumName?: string
  interval?: string
}

export interface ParsedExternalPlaylist {
  platform: ExternalPlatformId | 'text'
  name: string
  tracks: ParsedExternalTrack[]
}

export interface DetectedPlaylistInput {
  platform: Exclude<PlaylistPlatformId, 'auto'> | null
  normalizedInput: string
  isNativeDirect: boolean
  needsPlatformHint: boolean
}

export interface ImportProgress {
  stage: 'parsing' | 'matching' | 'saving'
  platform?: ResolvedPlatformId
  playlistName?: string
  current: number
  total: number
  matched: number
  failed: number
  currentTrack?: string
}

export interface ImportResult {
  listId: string
  listName: string
  platform: ResolvedPlatformId
  totalParsed: number
  importedCount: number
  unmatchedTracks: Array<{ name: string, singer: string }>
  cancelled: boolean
  isNativeDirect: boolean
}

export interface ImportCancelToken {
  cancelled: boolean
}

export interface PlatformOption {
  id: PlaylistPlatformId
  label: string
  shortLabel: string
  isNative: boolean
}

export const PLAYLIST_PLATFORMS: readonly PlatformOption[] = [
  { id: 'auto', label: '自动识别', shortLabel: '自动', isNative: false },
  { id: 'wy', label: '网易云音乐', shortLabel: '网易云', isNative: true },
  { id: 'tx', label: 'QQ音乐', shortLabel: 'QQ音乐', isNative: true },
  { id: 'kg', label: '酷狗 / 酷狗码', shortLabel: '酷狗', isNative: true },
  { id: 'kw', label: '酷我音乐', shortLabel: '酷我', isNative: true },
  { id: 'bodian', label: '波点音乐', shortLabel: '波点', isNative: false },
  { id: 'mg', label: '咪咕音乐', shortLabel: '咪咕', isNative: true },
  { id: 'qishui', label: '汽水音乐', shortLabel: '汽水', isNative: false },
  { id: 'applemusic', label: 'Apple Music', shortLabel: 'Apple', isNative: false },
  { id: 'spotify', label: 'Spotify', shortLabel: 'Spotify', isNative: false },
] as const

export const MATCH_SOURCE_OPTIONS: ReadonlyArray<{ id: MatchTargetSource, label: string }> = [
  { id: 'auto', label: '全源自动' },
  { id: 'wy', label: '网易云' },
  { id: 'tx', label: 'QQ音乐' },
  { id: 'kg', label: '酷狗' },
  { id: 'kw', label: '酷我' },
  { id: 'mg', label: '咪咕' },
] as const

export const getPlatformLabel = (platform: PlaylistPlatformId | 'text'): string => {
  if (platform === 'text') return '纯文本歌单'
  return PLAYLIST_PLATFORMS.find(p => p.id === platform)?.label ?? platform
}

const NATIVE_PLATFORMS = new Set<string>(['wy', 'tx', 'kg', 'kw', 'mg'])
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const MAX_EXTERNAL_TRACKS = 2000

const isNativePlatform = (id: string): id is NativePlatformId => NATIVE_PLATFORMS.has(id)

const extractUrlFromText = (text: string): string | null => {
  const match = /https?:\/\/[^\s<>"{}|\\^`[\]）)】》」，。！？；]+/i.exec(text)
  if (!match) return null
  return match[0].replace(/[.,;:!?'"）)】》]+$/, '')
}

const getHostname = (url: string): string => {
  const match = /^https?:\/\/([^/?#:]+)/i.exec(url)
  return match ? match[1].toLowerCase() : ''
}

const hostMatches = (host: string, domain: string): boolean => {
  return host === domain || host.endsWith('.' + domain)
}

const detectPlatformByUrl = (url: string): Exclude<PlaylistPlatformId, 'auto'> | null => {
  const host = getHostname(url)
  if (!host) return null

  if (hostMatches(host, '163.com') || hostMatches(host, '163cn.tv') || hostMatches(host, '163cn.com')) return 'wy'
  if (hostMatches(host, 'y.qq.com') || (hostMatches(host, 'qq.com') && /(?:taoge|playlist|playsquare|disstid|fcgi-bin|c6\.|u6\.|i\.y\.)/i.test(url))) return 'tx'
  if (hostMatches(host, 'kugou.com')) return 'kg'
  if (host === 'bd-api.kuwo.cn' || (hostMatches(host, 'kuwo.cn') && /bodian|playlistId=/i.test(url))) return 'bodian'
  if (hostMatches(host, 'kuwo.cn')) return 'kw'
  if (hostMatches(host, 'migu.cn')) return 'mg'
  if (
    hostMatches(host, 'qishui.douyin.com') ||
    hostMatches(host, 'qishui.com') ||
    hostMatches(host, 'luna.douyin.com') ||
    (hostMatches(host, 'music.douyin.com') && /qishui|playlist/i.test(url))
  ) return 'qishui'
  if (hostMatches(host, 'music.apple.com') || host === 'geo.music.apple.com') return 'applemusic'
  if (host === 'open.spotify.com' || host === 'play.spotify.com' || host === 'spotify.link' || host === 'spoti.fi') return 'spotify'

  return null
}

/**
 * 智能识别用户粘贴的歌单分享文案 / 链接 / 酷狗码 / 纯 ID
 */
export const detectPlaylistInput = (
  rawText: string,
  selectedPlatform: PlaylistPlatformId = 'auto',
): DetectedPlaylistInput => {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return {
      platform: selectedPlatform === 'auto' ? null : selectedPlatform,
      normalizedInput: '',
      isNativeDirect: selectedPlatform !== 'auto' && isNativePlatform(selectedPlatform),
      needsPlatformHint: false,
    }
  }

  // 保留网易云私密歌单 ###MUSIC_U 令牌后缀
  let tokenSuffix = ''
  let mainText = trimmed
  const tokenIdx = trimmed.indexOf('###')
  if (tokenIdx > -1) {
    const tokenPart = trimmed.slice(tokenIdx + 3).trim().split(/\s+/)[0] ?? ''
    if (tokenPart) tokenSuffix = `###${tokenPart}`
    mainText = trimmed.slice(0, tokenIdx).trim()
  }

  const extractedUrl = extractUrlFromText(mainText)
  if (extractedUrl) {
    const urlPlatform = detectPlatformByUrl(extractedUrl)
    const finalPlatform = selectedPlatform === 'auto' ? urlPlatform : selectedPlatform
    const normalized = finalPlatform === 'wy' && tokenSuffix ? `${extractedUrl}${tokenSuffix}` : extractedUrl
    const isNative = finalPlatform != null && (
      isNativePlatform(finalPlatform) ||
      (finalPlatform === 'bodian' && /playlistId=\d+/i.test(extractedUrl) && /source=\d+/i.test(extractedUrl))
    )
    return {
      platform: finalPlatform,
      normalizedInput: normalized,
      isNativeDirect: isNative,
      needsPlatformHint: false,
    }
  }

  // Spotify URI
  const spotifyUri = /spotify:playlist:([A-Za-z0-9]{22})/i.exec(mainText)
  if (spotifyUri) {
    return {
      platform: 'spotify',
      normalizedInput: `https://open.spotify.com/playlist/${spotifyUri[1]}`,
      isNativeDirect: false,
      needsPlatformHint: false,
    }
  }

  // 酷狗 gcid / collection 标识或带「酷狗码」字样
  if (/gcid_\w+/i.test(mainText) || /collection_\w+/i.test(mainText)) {
    const m = /(?:gcid|collection)_\w+/i.exec(mainText)
    return {
      platform: selectedPlatform === 'auto' ? 'kg' : selectedPlatform,
      normalizedInput: m ? m[0] : mainText,
      isNativeDirect: selectedPlatform === 'auto' || isNativePlatform(selectedPlatform),
      needsPlatformHint: false,
    }
  }

  if (/酷狗码|酷狗/.test(mainText)) {
    const digits = /\d{4,12}/.exec(mainText)?.[0]
    if (digits) {
      return {
        platform: selectedPlatform === 'auto' ? 'kg' : selectedPlatform,
        normalizedInput: digits,
        isNativeDirect: true,
        needsPlatformHint: false,
      }
    }
  }

  // Apple Music pl.xxx ID
  if (/^pl\.[A-Za-z0-9.-]+$/i.test(mainText)) {
    return {
      platform: 'applemusic',
      normalizedInput: `https://music.apple.com/cn/playlist/${mainText}`,
      isNativeDirect: false,
      needsPlatformHint: false,
    }
  }

  // 明确选择了平台时直接接受纯 ID
  if (selectedPlatform !== 'auto') {
    let normalized = mainText
    if (selectedPlatform === 'wy' && tokenSuffix) {
      normalized = `${mainText}${tokenSuffix}`
    } else if (selectedPlatform === 'spotify' && /^[A-Za-z0-9]{22}$/.test(mainText)) {
      normalized = `https://open.spotify.com/playlist/${mainText}`
    }
    return {
      platform: selectedPlatform,
      normalizedInput: normalized,
      isNativeDirect: isNativePlatform(selectedPlatform),
      needsPlatformHint: false,
    }
  }

  // 分享文案关键词辅助判断（配合纯数字 ID）
  const bareDigits = /\b(\d{5,20})\b/.exec(mainText)?.[1]
  if (bareDigits) {
    if (mainText.includes('网易云')) {
      return { platform: 'wy', normalizedInput: tokenSuffix ? `${bareDigits}${tokenSuffix}` : bareDigits, isNativeDirect: true, needsPlatformHint: false }
    }
    if (/QQ音乐|qq音乐/i.test(mainText)) {
      return { platform: 'tx', normalizedInput: bareDigits, isNativeDirect: true, needsPlatformHint: false }
    }
    if (mainText.includes('酷我')) {
      return { platform: 'kw', normalizedInput: bareDigits, isNativeDirect: true, needsPlatformHint: false }
    }
    if (mainText.includes('咪咕')) {
      return { platform: 'mg', normalizedInput: bareDigits, isNativeDirect: true, needsPlatformHint: false }
    }
    if (mainText.includes('汽水')) {
      return { platform: 'qishui', normalizedInput: bareDigits, isNativeDirect: false, needsPlatformHint: false }
    }
    if (mainText.includes('波点')) {
      return { platform: 'bodian', normalizedInput: bareDigits, isNativeDirect: false, needsPlatformHint: false }
    }
    return {
      platform: null,
      normalizedInput: bareDigits,
      isNativeDirect: false,
      needsPlatformHint: true,
    }
  }

  return {
    platform: null,
    normalizedInput: trimmed,
    isNativeDirect: false,
    needsPlatformHint: false,
  }
}

/**
 * 解析纯文本歌单（每行一首：歌名 - 歌手 或 歌手 - 歌名，兼容编号/符号前缀）
 */
export const parseTextPlaylist = (
  rawText: string,
  order: TextLineOrder = 'title_artist',
): ParsedExternalTrack[] => {
  const lines = rawText.split(/\r?\n/)
  const tracks: ParsedExternalTrack[] = []
  const seen = new Set<string>()

  for (const rawLine of lines) {
    let line = rawLine.trim()
    if (!line) continue
    if (line.startsWith('#') || line.startsWith('//')) continue

    // 去除常见行首序号：1. / 01、 / 1) / [1] / - / •
    line = line.replace(/^(?:\[\d+\]|\(?\d+\)?[.、)\s]+|[-•·*]\s+)/, '').trim()
    if (!line) continue

    let partA = ''
    let partB = ''
    const sepMatch = /\s+(?:-|—|–|\|)\s+|\t/.exec(line)
    if (sepMatch) {
      partA = line.slice(0, sepMatch.index).trim()
      partB = line.slice(sepMatch.index + sepMatch[0].length).trim()
    } else if (line.includes(' - ')) {
      const idx = line.indexOf(' - ')
      partA = line.slice(0, idx).trim()
      partB = line.slice(idx + 3).trim()
    } else if (line.includes('-') && !/^https?:/i.test(line)) {
      const idx = line.lastIndexOf('-')
      const left = line.slice(0, idx).trim()
      const right = line.slice(idx + 1).trim()
      if (left && right) {
        partA = left
        partB = right
      } else {
        partA = line
      }
    } else {
      partA = line
    }

    const name = order === 'artist_title' && partB ? partB : partA
    const singer = order === 'artist_title' && partB ? partA : partB
    if (!name) continue

    const key = `${name.toLowerCase()}::${singer.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)

    tracks.push({ name, singer })
    if (tracks.length >= MAX_EXTERNAL_TRACKS) break
  }

  return tracks
}

// ============================================================
// 原生平台高可用直导与兜底通道（参考 Bistutu/GoMusic 实测接口）
// ============================================================

const buildNetEaseNativeTrack = (item: any, privilege: any): LX.Music.MusicInfoOnline | null => {
  if (!item?.id) return null
  const types: Array<{ type: string, size: string | null }> = []
  const _types: Record<string, { size: string | null }> = {}
  const maxbr = Number(privilege?.maxbr ?? 320000)

  if (privilege?.maxBrLevel === 'hires') {
    const size = item.hr?.size ? sizeFormate(Number(item.hr.size)) : null
    types.push({ type: 'flac24bit', size })
    _types.flac24bit = { size }
  }
  if (maxbr >= 999000) {
    const size = item.sq?.size ? sizeFormate(Number(item.sq.size)) : null
    types.push({ type: 'flac', size })
    _types.flac = { size }
  }
  if (maxbr >= 320000) {
    const size = item.h?.size ? sizeFormate(Number(item.h.size)) : null
    types.push({ type: '320k', size })
    _types['320k'] = { size }
  }
  const size128 = item.l?.size ? sizeFormate(Number(item.l.size)) : null
  types.push({ type: '128k', size: size128 })
  _types['128k'] = { size: size128 }
  types.reverse()

  const artists: string[] = Array.isArray(item.ar)
    ? item.ar.map((a: any) => String(a?.name ?? '').trim()).filter(Boolean)
    : Array.isArray(item.artists)
      ? item.artists.map((a: any) => String(a?.name ?? '').trim()).filter(Boolean)
      : []

  const dtMs = Number(item.dt ?? item.duration ?? 0)
  const oldInfo = item.pc
    ? {
        singer: String(item.pc.ar ?? ''),
        name: String(item.pc.sn ?? ''),
        albumName: String(item.pc.alb ?? ''),
        albumId: item.al?.id ?? '',
        source: 'wy',
        interval: dtMs > 0 ? formatPlayTime(dtMs / 1000) : '',
        songmid: item.id,
        img: String(item.al?.picUrl ?? ''),
        types,
        _types,
      }
    : {
        singer: artists.join('、'),
        name: String(item.name ?? ''),
        albumName: String(item.al?.name ?? item.album?.name ?? ''),
        albumId: item.al?.id ?? item.album?.id ?? '',
        source: 'wy',
        interval: dtMs > 0 ? formatPlayTime(dtMs / 1000) : '',
        songmid: item.id,
        img: String(item.al?.picUrl ?? item.album?.picUrl ?? ''),
        types,
        _types,
      }

  if (!oldInfo.name) return null
  return toNewMusicInfo(oldInfo) as LX.Music.MusicInfoOnline
}

const resolveNetEasePlaylistId = async(rawInput: string): Promise<{ id: string, cookie: string }> => {
  let idPart = rawInput.trim()
  let cookie = 'MUSIC_U='
  if (idPart.includes('###')) {
    const [urlPart, tokenPart] = idPart.split('###')
    idPart = urlPart.trim()
    if (tokenPart?.trim()) cookie = `MUSIC_U=${tokenPart.trim()}`
  }

  const extractId = (str: string): string => {
    if (/^\d+$/.test(str)) return str
    const qMatch = /[?&]id=(\d+)/i.exec(str)
    if (qMatch) return qMatch[1]
    const pMatch = /\/playlist\/(\d+)/i.exec(str)
    if (pMatch) return pMatch[1]
    return ''
  }

  let id = extractId(idPart)
  if (!id && /^https?:\/\//i.test(idPart)) {
    const resp = await httpFetch(idPart, {
      headers: { 'User-Agent': MOBILE_UA },
      timeout: 15000,
    }).promise
    id = extractId(String(resp.url ?? ''))
    if (!id && typeof resp.body === 'string') {
      id = /playlist\?id=(\d+)/i.exec(resp.body)?.[1] ?? /\/playlist\/(\d+)/i.exec(resp.body)?.[1] ?? ''
    }
  }

  if (!id) {
    throw new Error('未能从网易云链接中提取到有效的歌单 ID')
  }
  return { id, cookie }
}

const fetchNetEasePlaylistDirect = async(
  rawInput: string,
  onProgress?: (progress: ImportProgress) => void,
  cancelToken?: ImportCancelToken,
): Promise<{ name: string, sourceListId: string, tracks: LX.Music.MusicInfoOnline[] }> => {
  const { id, cookie } = await resolveNetEasePlaylistId(rawInput)
  const headers = {
    'User-Agent': DESKTOP_UA,
    Referer: 'https://music.163.com/',
    Cookie: cookie,
  }

  const resp = await httpFetch('https://music.163.com/api/v6/playlist/detail', {
    method: 'post',
    headers,
    credentials: 'omit',
    form: {
      id,
      n: '100000',
      s: '8',
    },
    timeout: 15000,
  }).promise

  const body: any = resp.body
  if (body?.code === 401 || body?.code === 403) {
    throw new Error('该网易云歌单未公开，请先设为公开或在链接后追加 ###MUSIC_U')
  }
  if (resp.statusCode !== 200 || body?.code !== 200 || !body?.playlist) {
    throw new Error(`无法读取网易云歌单（code=${String(body?.code ?? resp.statusCode)}），请确认歌单已公开`)
  }

  const playlist = body.playlist
  const playlistName = String(playlist.name ?? '').trim() || '网易云歌单'
  const rawTrackIds: any[] = Array.isArray(playlist.trackIds) ? playlist.trackIds : []
  const ids = rawTrackIds
    .map(item => String(item?.id ?? '').trim())
    .filter(Boolean)
    .slice(0, MAX_EXTERNAL_TRACKS)

  const seedMap = new Map<string, LX.Music.MusicInfoOnline>()
  const embeddedTracks: any[] = Array.isArray(playlist.tracks) ? playlist.tracks : []
  const embeddedPrivs: any[] = Array.isArray(body.privileges) ? body.privileges : []
  const embeddedPrivMap = new Map<string, any>()
  for (const priv of embeddedPrivs) {
    if (priv?.id != null) embeddedPrivMap.set(String(priv.id), priv)
  }
  for (const song of embeddedTracks) {
    const sid = String(song?.id ?? '')
    const native = buildNetEaseNativeTrack(song, embeddedPrivMap.get(sid))
    if (native && sid) seedMap.set(sid, native)
  }

  if (ids.length === 0) {
    const tracks = Array.from(seedMap.values())
    if (!tracks.length) throw new Error('该网易云歌单为空或未公开')
    return { name: playlistName, sourceListId: id, tracks }
  }

  const missingIds = ids.filter(sid => !seedMap.has(sid))
  const total = ids.length
  let loadedCount = total - missingIds.length

  onProgress?.({
    stage: 'parsing',
    platform: 'wy',
    playlistName,
    current: loadedCount,
    total,
    matched: loadedCount,
    failed: 0,
  })

  // 分片 200 首批量拉取歌曲详情（避开网易云单次大批量截断与封禁）
  const chunkSize = 200
  for (let start = 0; start < missingIds.length; start += chunkSize) {
    if (cancelToken?.cancelled) throw new Error('已取消导入')
    const chunk = missingIds.slice(start, start + chunkSize)
    let chunkLoaded = 0

    try {
      const detailResp = await httpFetch('https://music.163.com/api/v3/song/detail', {
        method: 'post',
        headers,
        credentials: 'omit',
        form: {
          c: JSON.stringify(chunk.map(sid => ({ id: Number(sid) || sid }))),
        },
        timeout: 15000,
      }).promise
      const detailBody: any = detailResp.body
      if (detailResp.statusCode === 200 && detailBody?.code === 200 && Array.isArray(detailBody.songs)) {
        const privMap = new Map<string, any>()
        if (Array.isArray(detailBody.privileges)) {
          for (const priv of detailBody.privileges) {
            if (priv?.id != null) privMap.set(String(priv.id), priv)
          }
        }
        for (const song of detailBody.songs) {
          const sid = String(song?.id ?? '')
          const native = buildNetEaseNativeTrack(song, privMap.get(sid))
          if (native && sid && !seedMap.has(sid)) {
            seedMap.set(sid, native)
            chunkLoaded++
          }
        }
      }
    } catch {}

    // 若 v3 分片仍有缺失，降级走旧版只读详情接口补全
    const stillMissing = chunk.filter(sid => !seedMap.has(sid))
    if (stillMissing.length > 0 && !cancelToken?.cancelled) {
      try {
        const legacyResp = await httpFetch(
          `https://music.163.com/api/song/detail?ids=${encodeURIComponent(JSON.stringify(stillMissing))}`,
          { headers, credentials: 'omit', timeout: 15000 },
        ).promise
        const legacyBody: any = legacyResp.body
        if (legacyResp.statusCode === 200 && legacyBody?.code === 200 && Array.isArray(legacyBody.songs)) {
          for (const song of legacyBody.songs) {
            const sid = String(song?.id ?? '')
            const native = buildNetEaseNativeTrack(song, null)
            if (native && sid && !seedMap.has(sid)) {
              seedMap.set(sid, native)
              chunkLoaded++
            }
          }
        }
      } catch {}
    }

    loadedCount += chunkLoaded
    onProgress?.({
      stage: 'parsing',
      platform: 'wy',
      playlistName,
      current: Math.min(total, loadedCount),
      total,
      matched: Math.min(total, loadedCount),
      failed: 0,
    })
  }

  const orderedTracks: LX.Music.MusicInfoOnline[] = []
  for (const sid of ids) {
    const track = seedMap.get(sid)
    if (track) orderedTracks.push(track)
  }

  if (!orderedTracks.length) {
    throw new Error('未能读取到网易云歌单曲目，请稍后重试')
  }

  return {
    name: playlistName,
    sourceListId: rawInput.includes('###') ? rawInput : id,
    tracks: deduplicationList(orderedTracks),
  }
}

const buildQQNativeTrack = (song: any): LX.Music.MusicInfoOnline | null => {
  const songmid = String(song?.songmid ?? song?.mid ?? '').trim()
  const name = String(song?.songname ?? song?.name ?? song?.title ?? '').trim()
  if (!songmid || !name) return null

  const singers: string[] = Array.isArray(song?.singer)
    ? song.singer.map((s: any) => String(s?.name ?? '').trim()).filter(Boolean)
    : []
  const file = song?.file ?? {}
  const size128 = Number(file.size_128mp3 ?? song?.size128 ?? 0)
  const size320 = Number(file.size_320mp3 ?? song?.size320 ?? 0)
  const sizeFlac = Number(file.size_flac ?? song?.sizeflac ?? 0)
  const sizeHires = Number(file.size_hires ?? 0)

  const types: Array<{ type: string, size: string }> = []
  const _types: Record<string, { size: string }> = {}
  if (size128 > 0) {
    const size = sizeFormate(size128)
    types.push({ type: '128k', size })
    _types['128k'] = { size }
  }
  if (size320 > 0) {
    const size = sizeFormate(size320)
    types.push({ type: '320k', size })
    _types['320k'] = { size }
  }
  if (sizeFlac > 0) {
    const size = sizeFormate(sizeFlac)
    types.push({ type: 'flac', size })
    _types.flac = { size }
  }
  if (sizeHires > 0) {
    const size = sizeFormate(sizeHires)
    types.push({ type: 'flac24bit', size })
    _types.flac24bit = { size }
  }
  if (types.length === 0) {
    types.push({ type: '128k', size: '' })
    _types['128k'] = { size: '' }
  }

  const albumMid = String(song?.albummid ?? song?.album?.mid ?? '').trim()
  const albumId = song?.albumid ?? song?.album?.id ?? ''
  const albumName = String(song?.albumname ?? song?.album?.name ?? '').trim()
  const intervalSec = Number(song?.interval ?? 0)
  const strMediaMid = String(file.media_mid ?? song?.strMediaMid ?? songmid)
  const img = albumMid ? `https://y.gtimg.cn/music/photo_new/T002R500x500M000${albumMid}.jpg` : ''

  return toNewMusicInfo({
    singer: singers.join('、'),
    name,
    albumName,
    albumId,
    albumMid,
    songmid,
    songId: song?.songid ?? song?.id ?? '',
    strMediaMid,
    source: 'tx',
    interval: intervalSec > 0 ? formatPlayTime(intervalSec) : '',
    img,
    types,
    _types,
  }) as LX.Music.MusicInfoOnline
}

const fetchQQPlaylistFallback = async(rawInput: string): Promise<{ name: string, sourceListId: string, tracks: LX.Music.MusicInfoOnline[] }> => {
  const extractId = (str: string): string => {
    if (/^\d+$/.test(str)) return str
    return /\/playlist\/(\d+)/i.exec(str)?.[1] ?? /[?&](?:id|disstid)=(\d+)/i.exec(str)?.[1] ?? ''
  }

  let id = extractId(rawInput)
  if (!id && /^https?:\/\//i.test(rawInput)) {
    const resp = await httpFetch(rawInput, { headers: { 'User-Agent': MOBILE_UA }, timeout: 15000 }).promise
    id = extractId(String(resp.url ?? ''))
  }
  if (!id) throw new Error('无法从 QQ 音乐链接中识别歌单 ID')

  const headers = {
    Referer: 'https://y.qq.com/',
    Origin: 'https://y.qq.com',
    'User-Agent': DESKTOP_UA,
  }
  const endpoints = [
    `https://c.y.qq.com/v8/fcg-bin/fcg_v8_playlist_cp.fcg?id=${encodeURIComponent(id)}&format=json&inCharset=utf-8&outCharset=utf-8`,
    `https://i.y.qq.com/v8/fcg-bin/fcg_v8_playlist_cp.fcg?id=${encodeURIComponent(id)}&format=json&inCharset=utf-8&outCharset=utf-8`,
    `https://i.y.qq.com/qzone-music/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg?type=1&utf8=1&onlysong=0&nosign=1&disstid=${encodeURIComponent(id)}&format=json`,
  ]

  for (const endpoint of endpoints) {
    try {
      const resp = await httpFetch(endpoint, { headers, timeout: 15000 }).promise
      let body: any = resp.body
      if (typeof body === 'string') {
        const trimmed = body.trim().replace(/;$/, '')
        const lp = trimmed.indexOf('(')
        if (lp > 0 && trimmed.endsWith(')')) {
          try {
            body = JSON.parse(trimmed.slice(lp + 1, -1))
          } catch {}
        }
      }
      const cdlist: any[] = body?.data?.cdlist ?? body?.cdlist ?? []
      const cd = cdlist[0]
      const songlist: any[] = Array.isArray(cd?.songlist) ? cd.songlist : []
      if (songlist.length > 0) {
        const tracks = songlist
          .map(buildQQNativeTrack)
          .filter((item): item is LX.Music.MusicInfoOnline => item != null)
        if (tracks.length > 0) {
          return {
            name: String(cd.dissname ?? '').trim() || 'QQ音乐歌单',
            sourceListId: id,
            tracks: deduplicationList(tracks),
          }
        }
      }
    } catch {}
  }

  throw new Error('QQ 音乐歌单暂时无法读取，请确认歌单已设为公开')
}

const formatImportError = (err: unknown): string => {
  const raw = err instanceof Error ? err.message : String(err ?? '')
  const trimmed = raw.trim()
  if (!trimmed) return '歌单导入失败，请稍后重试'
  const lower = trimmed.toLowerCase()
  if (lower === 'try max num' || lower === 'link try max num' || lower === 'failed' || lower === 'get list error') {
    return '歌单读取失败，请确认链接有效且歌单已设为公开后重试'
  }
  if (lower.includes('network request failed')) {
    return '网络连接失败，请检查网络后重试'
  }
  if (lower.includes('aborted') || lower.includes('timeout')) {
    return '请求超时，请检查网络环境后重试'
  }
  return trimmed
}

// ============================================================
// 外部平台公开歌单解析器（参考 Bistutu/GoMusic & LengxiQwQ/playlistout）
// ============================================================

const extractJsonObjectAt = (text: string, startIdx: number): any => {
  const openIdx = text.indexOf('{', startIdx)
  if (openIdx < 0) return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }
    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(openIdx, i + 1))
        } catch {
          return null
        }
      }
    }
  }
  return null
}

const parseQishuiMediaList = (medias: any[]): ParsedExternalTrack[] => {
  const tracks: ParsedExternalTrack[] = []
  const seen = new Set<string>()
  for (const media of medias) {
    if (!media || media.type !== 'track') continue
    const song = media.entity?.track_wrapper?.track?.name
      ? media.entity.track_wrapper.track
      : media.entity?.track
    if (!song?.name) continue
    const name = String(song.name).trim()
    if (!name) continue
    const artists: string[] = Array.isArray(song.artists)
      ? song.artists.map((a: any) => String(a?.name ?? '').trim()).filter(Boolean)
      : []
    const singer = artists.join('、')
    const dedupeKey = song.id ? `id:${String(song.id)}` : `${name.toLowerCase()}::${singer.toLowerCase()}`
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    const durationSec: number = typeof song.duration === 'number'
      ? (song.duration > 10000 ? song.duration / 1000 : song.duration)
      : 0
    tracks.push({
      name,
      singer,
      albumName: song.album?.name ? String(song.album.name).trim() : undefined,
      interval: durationSec > 0 ? formatPlayTime(durationSec) : undefined,
    })
  }
  return tracks
}

const parseQishuiPlaylist = async(input: string): Promise<ParsedExternalPlaylist> => {
  let playlistId = /^\d+$/.test(input) ? input : ''
  let fallbackHtml = ''

  if (!playlistId) {
    playlistId = /[?&]playlist_id=(\d+)/i.exec(input)?.[1] ?? /\/playlist\/(\d+)/i.exec(input)?.[1] ?? ''
  }

  if (!playlistId && /^https?:\/\//i.test(input)) {
    const resp = await httpFetch(input, {
      headers: { 'User-Agent': MOBILE_UA },
      timeout: 15000,
    }).promise
    const resolvedUrl = String(resp.url ?? '')
    playlistId = /[?&]playlist_id=(\d+)/i.exec(resolvedUrl)?.[1] ?? /\/playlist\/(\d+)/i.exec(resolvedUrl)?.[1] ?? ''
    if (typeof resp.body === 'string') {
      fallbackHtml = resp.body
      if (!playlistId) {
        playlistId = /"playlist_id"\s*:\s*"?(\d+)"?/i.exec(resp.body)?.[1] ?? ''
      }
    }
  }

  if (!playlistId) {
    throw new Error('无法从汽水音乐链接中解析歌单 ID，请确认这是公开歌单分享链接')
  }

  const endpoints = [
    'https://beta-luna.douyin.com/luna/playlist/detail',
    'https://api.qishui.com/luna/playlist/detail',
    'https://api5-lf.qishui.com/luna/playlist/detail',
  ]

  let playlistName = ''
  const allTracks: ParsedExternalTrack[] = []
  const seen = new Set<string>()
  let cursor = '0'
  const seenCursors = new Set<string>()
  let preferredHost = 0

  for (let pageIndex = 0; pageIndex < 40 && !seenCursors.has(cursor); pageIndex++) {
    seenCursors.add(cursor)
    let pageData: any = null
    for (let attempt = 0; attempt < endpoints.length; attempt++) {
      const hostIdx = (preferredHost + attempt) % endpoints.length
      try {
        const resp = await httpFetch(endpoints[hostIdx], {
          method: 'post',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Luna/19.1.0 Android',
          },
          body: {
            playlist_id: playlistId,
            cursor,
            count: 200,
          },
          timeout: 15000,
        }).promise
        const body: any = resp.body
        if (body && typeof body === 'object' && body.status_code === 0 && body.playlist?.title) {
          pageData = body
          preferredHost = hostIdx
          break
        }
      } catch {
        // 尝试下一个接口域名
      }
    }

    if (!pageData) break

    if (!playlistName && pageData.playlist?.title) {
      playlistName = String(pageData.playlist.title).trim()
    }
    const rawMedias: any[] = Array.isArray(pageData.media_resources) ? pageData.media_resources : []
    const pageTracks = parseQishuiMediaList(rawMedias)
    let added = 0
    for (const track of pageTracks) {
      const key = `${track.name.toLowerCase()}::${track.singer.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      allTracks.push(track)
      added++
      if (allTracks.length >= MAX_EXTERNAL_TRACKS) break
    }
    const totalCount = typeof pageData.playlist?.count_tracks === 'number' ? pageData.playlist.count_tracks : 0
    if (allTracks.length >= MAX_EXTERNAL_TRACKS || (!pageData.has_more && allTracks.length >= totalCount) || added === 0) {
      break
    }
    const nextCursor = pageData.next_cursor != null ? String(pageData.next_cursor) : ''
    if (!nextCursor || seenCursors.has(nextCursor)) break
    cursor = nextCursor
  }

  // 若 Luna API 未拿到完整数据，降级解析分享页内嵌 _ROUTER_DATA
  if (allTracks.length === 0) {
    let html = fallbackHtml
    if (!html) {
      const resp = await httpFetch(`https://music.douyin.com/qishui/share/playlist?playlist_id=${encodeURIComponent(playlistId)}`, {
        headers: { 'User-Agent': MOBILE_UA },
        timeout: 15000,
      }).promise
      if (typeof resp.body === 'string') html = resp.body
    }
    const markerIdx = html.indexOf('_ROUTER_DATA')
    if (markerIdx >= 0) {
      const routerData = extractJsonObjectAt(html, markerIdx)
      const page = routerData?.loaderData?.playlist_page
      if (page?.playlistInfo?.title) {
        playlistName = String(page.playlistInfo.title).trim()
      }
      if (Array.isArray(page?.medias)) {
        const routerMedias: any[] = page.medias
        allTracks.push(...parseQishuiMediaList(routerMedias))
      }
    }
  }

  if (allTracks.length === 0) {
    throw new Error('未能从汽水音乐读取歌曲，请确认歌单已设为公开')
  }

  return {
    platform: 'qishui',
    name: playlistName || '汽水音乐歌单',
    tracks: allTracks,
  }
}

const parseBodianPlaylist = async(input: string): Promise<ParsedExternalPlaylist> => {
  let targetUrl = input
  let playlistId = /^\d+$/.test(input) ? input : ''
  let source = '5'

  if (!playlistId && /^https?:\/\//i.test(input)) {
    playlistId = /[?&](?:playlistId|pid|id)=(\d+)/i.exec(input)?.[1] ?? ''
    source = /[?&](?:source|sourceType)=(\d+)/i.exec(input)?.[1] ?? '5'
    if (!playlistId) {
      const resp = await httpFetch(input, { headers: { 'User-Agent': MOBILE_UA }, timeout: 15000 }).promise
      targetUrl = String(resp.url ?? input)
      playlistId = /[?&](?:playlistId|pid|id)=(\d+)/i.exec(targetUrl)?.[1] ?? ''
      source = /[?&](?:source|sourceType)=(\d+)/i.exec(targetUrl)?.[1] ?? '5'
    }
  }

  if (!playlistId) {
    throw new Error('无法从波点音乐链接中识别歌单 ID')
  }

  const headers = {
    'User-Agent': 'Dart/3.3 (dart:io)',
    plat: 'win',
    'api-ver': 'application/json',
    channel: 'W1',
    net: 'wifi',
    ver: '1.1.5',
    svrver: '13',
    Referer: `https://h5app.kuwo.cn/m/bodian/collection.html?playlistId=${encodeURIComponent(playlistId)}&source=${encodeURIComponent(source)}`,
  }

  let playlistName = ''
  try {
    const infoResp = await httpFetch(
      `https://bd-api.kuwo.cn/api/service/playlist/info/${encodeURIComponent(playlistId)}?source=${encodeURIComponent(source)}`,
      { headers, timeout: 12000 },
    ).promise
    const infoBody: any = infoResp.body
    if (infoBody?.code == 200 && infoBody?.data?.name) {
      playlistName = String(infoBody.data.name).trim()
    }
  } catch {}

  const tracks: ParsedExternalTrack[] = []
  const seen = new Set<string>()
  const pageSize = 100

  for (let pn = 1; pn <= 20; pn++) {
    const resp = await httpFetch(
      `https://bd-api.kuwo.cn/api/service/playlist/${encodeURIComponent(playlistId)}/musicList?source=${encodeURIComponent(source)}&pn=${pn}&rn=${pageSize}`,
      { headers, timeout: 15000 },
    ).promise
    const body: any = resp.body
    const data = body?.data
    const list: any[] = Array.isArray(data?.list) ? data.list : []
    if (!list.length) break

    let added = 0
    for (const song of list) {
      const name = String(song.name ?? song.songName ?? '').trim()
      if (!name) continue
      const singer = Array.isArray(song.artists)
        ? song.artists.map((a: any) => String(a?.name ?? '').trim()).filter(Boolean).join('、')
        : String(song.artist ?? '').trim()
      const key = `${name.toLowerCase()}::${singer.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      const durationSec: number = typeof song.duration === 'number' ? song.duration : 0
      tracks.push({
        name,
        singer,
        albumName: song.album ? String(song.album).trim() : undefined,
        interval: durationSec > 0 ? formatPlayTime(durationSec) : undefined,
      })
      added++
      if (tracks.length >= MAX_EXTERNAL_TRACKS) break
    }
    const total = Number(data?.total ?? 0)
    if (added === 0 || tracks.length >= MAX_EXTERNAL_TRACKS || (total > 0 && tracks.length >= total) || list.length < pageSize) {
      break
    }
  }

  if (tracks.length === 0) {
    throw new Error('未能从波点音乐获取公开歌单内容')
  }

  return {
    platform: 'bodian',
    name: playlistName || '波点音乐歌单',
    tracks,
  }
}

let cachedAppleToken: { token: string, expiresAt: number } | null = null

const getAppleMusicToken = async(): Promise<string> => {
  if (cachedAppleToken && Date.now() < cachedAppleToken.expiresAt) {
    return cachedAppleToken.token
  }

  const pageResp = await httpFetch('https://music.apple.com/us/404', {
    headers: { 'User-Agent': DESKTOP_UA },
    timeout: 15000,
  }).promise
  const html = typeof pageResp.body === 'string' ? pageResp.body : ''
  const assetMatch = /src="(\/assets\/index~[^"]+\.js)"/.exec(html)
  if (!assetMatch) {
    throw new Error('无法获取 Apple Music 网页脚本，请检查网络环境')
  }

  const bundleResp = await httpFetch(`https://music.apple.com${assetMatch[1]}`, {
    headers: { 'User-Agent': DESKTOP_UA },
    timeout: 20000,
  }).promise
  const bundle = typeof bundleResp.body === 'string' ? bundleResp.body : ''
  const jwtCandidates = bundle.match(/eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/g) ?? []

  for (const candidate of jwtCandidates) {
    try {
      const payloadPart = candidate.split('.')[1]
      const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
      const decoded = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'))
      if (decoded?.iss === 'AMPWebPlay') {
        cachedAppleToken = { token: candidate, expiresAt: Date.now() + 30 * 60 * 1000 }
        return candidate
      }
    } catch {
      continue
    }
  }

  throw new Error('无法提取 Apple Music 公共访问令牌')
}

const parseAppleMusicPlaylist = async(input: string): Promise<ParsedExternalPlaylist> => {
  let targetUrl = input
  if (getHostname(targetUrl) === 'geo.music.apple.com') {
    const resp = await httpFetch(targetUrl, { headers: { 'User-Agent': DESKTOP_UA }, timeout: 15000 }).promise
    if (resp.url) targetUrl = String(resp.url)
  }

  const match = /music\.apple\.com\/([a-z]{2})\/playlist\/(?:[^/]+\/)?(pl\.[A-Za-z0-9.-]+)/i.exec(targetUrl)
  if (!match) {
    throw new Error('请粘贴完整的 Apple Music 公开歌单链接（包含地区代码与 pl.xxx）')
  }
  const country = match[1].toLowerCase()
  const pid = match[2]

  const token = await getAppleMusicToken()
  const headers = {
    Authorization: `Bearer ${token}`,
    Origin: 'https://music.apple.com',
    Referer: 'https://music.apple.com/',
    'User-Agent': DESKTOP_UA,
  }
  const root = 'https://amp-api.music.apple.com'

  const firstResp = await httpFetch(
    `${root}/v1/catalog/${country}/playlists/${encodeURIComponent(pid)}?include=tracks&extend=trackCount`,
    { headers, timeout: 15000 },
  ).promise
  const firstData: any = firstResp.body
  const playlistObj = firstData?.data?.[0]
  if (!playlistObj?.attributes) {
    throw new Error('该 Apple Music 歌单未公开或在当前地区不可用')
  }

  const playlistName = String(playlistObj.attributes.name ?? 'Apple Music 歌单').trim()
  const tracks: ParsedExternalTrack[] = []
  let block: any = playlistObj.relationships?.tracks
  const seenNext = new Set<string>()

  while (block && Array.isArray(block.data)) {
    for (const item of block.data) {
      const attr = item?.attributes
      if (!attr?.name) continue
      const ms = Number(attr.durationInMillis ?? 0)
      tracks.push({
        name: String(attr.name).trim(),
        singer: String(attr.artistName ?? '').trim(),
        albumName: attr.albumName ? String(attr.albumName).trim() : undefined,
        interval: ms > 0 ? formatPlayTime(ms / 1000) : undefined,
      })
      if (tracks.length >= MAX_EXTERNAL_TRACKS) break
    }
    const nextLink: string = typeof block.next === 'string' ? block.next : ''
    if (!nextLink || seenNext.has(nextLink) || tracks.length >= MAX_EXTERNAL_TRACKS) break
    seenNext.add(nextLink)
    const nextUrl = nextLink.startsWith('http') ? nextLink : `${root}${nextLink}`
    const nextResp = await httpFetch(nextUrl, { headers, timeout: 15000 }).promise
    block = nextResp.body
  }

  if (tracks.length === 0) {
    throw new Error('该 Apple Music 歌单为空或未能读取曲目')
  }

  return {
    platform: 'applemusic',
    name: playlistName,
    tracks,
  }
}

const parseSpotifyPlaylist = async(input: string): Promise<ParsedExternalPlaylist> => {
  let targetUrl = input
  const host = getHostname(targetUrl)
  if (host === 'spotify.link' || host === 'spoti.fi') {
    const resp = await httpFetch(targetUrl, { headers: { 'User-Agent': DESKTOP_UA }, timeout: 15000 }).promise
    if (resp.url) targetUrl = String(resp.url)
  }

  const match = /open\.spotify\.com\/(?:intl-[A-Za-z-]+\/)?playlist\/([A-Za-z0-9]{22})/i.exec(targetUrl)
  if (!match) {
    throw new Error('请粘贴有效的 Spotify 公开歌单链接')
  }
  const pid = match[1]

  const embedResp = await httpFetch(`https://open.spotify.com/embed/playlist/${pid}`, {
    headers: { 'User-Agent': DESKTOP_UA },
    timeout: 15000,
  }).promise
  const embedHtml = typeof embedResp.body === 'string' ? embedResp.body : ''
  const nextDataMatch = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(embedHtml)
  if (!nextDataMatch) {
    throw new Error('无法读取 Spotify 歌单页面，请检查网络环境或确认歌单已公开')
  }

  const nextData = JSON.parse(nextDataMatch[1])
  const session = nextData?.props?.pageProps?.state?.settings?.session
  const embedEntity = nextData?.props?.pageProps?.state?.data?.entity
  const accessToken: string = session?.accessToken ?? ''

  let playlistName = String(embedEntity?.name ?? embedEntity?.title ?? '').trim()
  const tracks: ParsedExternalTrack[] = []

  // 优先走 Pathfinder GraphQL 分页读取完整歌单（突破 embed 100 首上限）
  if (accessToken) {
    try {
      let offset = 0
      let totalCount = -1
      while (tracks.length < MAX_EXTERNAL_TRACKS) {
        const variables = JSON.stringify({
          uri: `spotify:playlist:${pid}`,
          offset,
          limit: 100,
          enableWatchFeedEntrypoint: false,
        })
        const extensions = JSON.stringify({
          persistedQuery: {
            version: 1,
            sha256Hash: 'a65e12194ed5fc443a1cdebed5fabe33ca5b07b987185d63c72483867ad13cb4',
          },
        })
        const query = `operationName=fetchPlaylist&variables=${encodeURIComponent(variables)}&extensions=${encodeURIComponent(extensions)}`
        const apiResp = await httpFetch(`https://api-partner.spotify.com/pathfinder/v1/query?${query}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'User-Agent': DESKTOP_UA,
          },
          timeout: 15000,
        }).promise
        const apiBody: any = apiResp.body
        const p = apiBody?.data?.playlistV2
        if (!p || apiBody?.errors) break

        if (!playlistName && p.name) playlistName = String(p.name).trim()
        totalCount = Number(p.content?.totalCount ?? 0)
        const items = Array.isArray(p.content?.items) ? p.content.items : []
        if (!items.length) break

        for (const item of items) {
          const data = item?.itemV2?.data
          if (!data?.name) continue
          const name = String(data.name).trim()
          const artists: string[] = Array.isArray(data.artists?.items)
            ? data.artists.items.map((a: any) => String(a?.profile?.name ?? '').trim()).filter(Boolean)
            : []
          const singer = artists.length ? artists.join('、') : String(data.artistName ?? '').trim()
          const albumName = String(data.albumOfTrack?.name ?? data.albumName ?? '').trim()
          const ms = Number(data.trackDuration?.totalMilliseconds ?? data.duration?.totalMilliseconds ?? 0)
          tracks.push({
            name,
            singer,
            albumName: albumName || undefined,
            interval: ms > 0 ? formatPlayTime(ms / 1000) : undefined,
          })
          if (tracks.length >= MAX_EXTERNAL_TRACKS) break
        }

        offset += items.length
        if (offset >= totalCount) break
      }
    } catch {
      // 降级使用 embed 曲目列表
    }
  }

  // 降级：直接读取 embed 内嵌的 trackList
  if (tracks.length === 0 && Array.isArray(embedEntity?.trackList)) {
    for (const item of embedEntity.trackList) {
      const name = String(item?.title ?? '').trim()
      if (!name) continue
      const singer = String(item?.subtitle ?? '').replace(/\u00a0/g, ' ').trim()
      const ms = Number(item?.duration ?? 0)
      tracks.push({
        name,
        singer,
        interval: ms > 0 ? formatPlayTime(ms / 1000) : undefined,
      })
    }
  }

  if (tracks.length === 0) {
    throw new Error('未能从 Spotify 读取曲目，请确认歌单已公开')
  }

  return {
    platform: 'spotify',
    name: playlistName || 'Spotify 歌单',
    tracks,
  }
}

// ============================================================
// 跨源歌曲智能匹配引擎（用于汽水 / Apple Music / Spotify / 纯文本）
// ============================================================

const normalizeMatchText = (str: string): string => {
  return String(str ?? '')
    .toLowerCase()
    .replace(/[\s'".,，。、·\-_~`!！?？()（）[\]【】<>《》/|&;；:：+]/g, '')
}

const stripBrackets = (str: string): string => {
  return String(str ?? '')
    .replace(/[(（[【][^()（）[\]【】]*[)）\]】]/g, '')
    .trim()
}

const parseIntervalSeconds = (interval?: string): number => {
  if (!interval) return 0
  const parts = interval.split(':').map(n => parseInt(n, 10)).filter(n => !Number.isNaN(n))
  let total = 0
  for (const part of parts) {
    total = total * 60 + part
  }
  return total
}

const splitSingers = (singer: string): string[] => {
  return String(singer ?? '')
    .split(/、|&|;|；|\/|,|，|\||\s+feat\.?\s+|\s+ft\.?\s+/i)
    .map(s => normalizeMatchText(s))
    .filter(Boolean)
}

const scoreSearchCandidate = (target: ParsedExternalTrack, candidate: any): number => {
  const tName = normalizeMatchText(target.name)
  const candName = String(candidate?.name ?? '')
  const cName = normalizeMatchText(candName)
  if (!tName || !cName) return 0

  const tNameClean = normalizeMatchText(stripBrackets(target.name))
  const cNameClean = normalizeMatchText(stripBrackets(candName))

  let score = 0
  if (cName === tName) {
    score += 60
  } else if (tNameClean && cNameClean && tNameClean === cNameClean) {
    score += 50
  } else if (cName.includes(tName) || tName.includes(cName)) {
    score += 34
  } else if (tNameClean && cNameClean && (cNameClean.includes(tNameClean) || tNameClean.includes(cNameClean))) {
    score += 26
  } else {
    return 0
  }

  const targetSingers = splitSingers(target.singer)
  const candSingers = splitSingers(String(candidate?.singer ?? ''))
  if (targetSingers.length > 0 && candSingers.length > 0) {
    const exactOverlap = targetSingers.some(ts => candSingers.some(cs => cs === ts || cs.includes(ts) || ts.includes(cs)))
    if (exactOverlap) score += 35
  } else if (targetSingers.length === 0) {
    score += 10
  }

  if (target.albumName && candidate?.albumName) {
    const ta = normalizeMatchText(target.albumName)
    const ca = normalizeMatchText(String(candidate.albumName))
    if (ta && ca && (ta === ca || ca.includes(ta) || ta.includes(ca))) {
      score += 10
    }
  }

  const tSec = parseIntervalSeconds(target.interval)
  const rawInterval: unknown = candidate?.interval
  const cSec = parseIntervalSeconds(typeof rawInterval === 'string' ? rawInterval : undefined)
  if (tSec > 0 && cSec > 0) {
    const diff = Math.abs(tSec - cSec)
    if (diff <= 3) score += 15
    else if (diff <= 8) score += 8
    else if (diff > 30) score -= 12
  }

  return score
}

const searchAndPickFromSource = async(
  source: LX.OnlineSource,
  track: ParsedExternalTrack,
  keyword: string,
  minScore: number,
): Promise<LX.Music.MusicInfoOnline | null> => {
  const sdk = (musicSdk as any)[source]
  if (!sdk?.musicSearch?.search) return null
  try {
    const res = await sdk.musicSearch.search(keyword, 1, 15)
    const list = Array.isArray(res?.list) ? res.list : []
    let best: any = null
    let bestScore = 0
    for (const item of list) {
      const score = scoreSearchCandidate(track, item)
      if (score > bestScore) {
        bestScore = score
        best = item
      }
    }
    if (best && bestScore >= minScore) {
      return toNewMusicInfo(best) as LX.Music.MusicInfoOnline
    }
  } catch {}
  return null
}

const matchSingleExternalTrack = async(
  track: ParsedExternalTrack,
  targetSource: MatchTargetSource,
): Promise<LX.Music.MusicInfoOnline | null> => {
  const query = `${track.name} ${track.singer}`.trim()
  if (!query) return null

  if (targetSource === 'auto') {
    try {
      const found = await findMusic({
        name: track.name,
        singer: track.singer,
        albumName: track.albumName ?? '',
        interval: track.interval ?? '',
        source: '',
      })
      if (Array.isArray(found) && found.length > 0) {
        return toNewMusicInfo(found[0]) as LX.Music.MusicInfoOnline
      }
    } catch {}

    // 柔和兜底：处理英文艺人名差异或轻微时长差导致的严格过滤未命中
    const fallbackSources: LX.OnlineSource[] = ['wy', 'tx', 'kw']
    for (const src of fallbackSources) {
      const hit = await searchAndPickFromSource(src, track, query, 34)
      if (hit) return hit
    }
    if (track.singer) {
      const cleanTitle = stripBrackets(track.name) || track.name
      const hit = await searchAndPickFromSource('wy', track, cleanTitle, 50)
      if (hit) return hit
    }
    return null
  }

  const directHit = await searchAndPickFromSource(targetSource, track, query, 34)
  if (directHit) return directHit

  if (track.singer) {
    const cleanTitle = stripBrackets(track.name) || track.name
    return searchAndPickFromSource(targetSource, track, cleanTitle, 55)
  }

  return null
}

const matchExternalTracks = async(
  tracks: ParsedExternalTrack[],
  targetSource: MatchTargetSource,
  platform: ResolvedPlatformId,
  playlistName: string,
  onProgress?: (progress: ImportProgress) => void,
  cancelToken?: ImportCancelToken,
): Promise<{
  matched: LX.Music.MusicInfoOnline[]
  unmatched: Array<{ name: string, singer: string }>
}> => {
  const total = tracks.length
  const results: Array<LX.Music.MusicInfoOnline | null> = new Array(total).fill(null)
  const unmatched: Array<{ name: string, singer: string }> = []
  let completed = 0
  let matchedCount = 0
  let failedCount = 0
  let cursor = 0

  const concurrency = Math.min(4, Math.max(1, total))

  const worker = async() => {
    while (true) {
      if (cancelToken?.cancelled) return
      const idx = cursor++
      if (idx >= total) return
      const track = tracks[idx]

      const found = await matchSingleExternalTrack(track, targetSource)
      if (found) {
        results[idx] = found
        matchedCount++
      } else {
        failedCount++
        unmatched.push({ name: track.name, singer: track.singer })
      }
      completed++
      onProgress?.({
        stage: 'matching',
        platform,
        playlistName,
        current: completed,
        total,
        matched: matchedCount,
        failed: failedCount,
        currentTrack: track.singer ? `${track.name} - ${track.singer}` : track.name,
      })
    }
  }

  await Promise.all(Array.from({ length: concurrency }, async() => worker()))

  const matched = deduplicationList(
    results.filter((item): item is LX.Music.MusicInfoOnline => item != null),
  )

  return { matched, unmatched }
}

// ============================================================
// 主导入入口
// ============================================================

const saveImportedTracks = async({
  tracks,
  destinationListId,
  listName,
  nativeSource,
  nativeSourceListId,
}: {
  tracks: LX.Music.MusicInfoOnline[]
  destinationListId: string
  listName: string
  nativeSource?: LX.OnlineSource
  nativeSourceListId?: string
}): Promise<{ listId: string, listName: string }> => {
  if (destinationListId === '__new__') {
    const newId = `userlist_${Date.now()}`
    const finalName = listName.trim() || '导入歌单'
    await createList({
      id: newId,
      name: finalName,
      list: tracks,
      source: nativeSource,
      sourceListId: nativeSourceListId,
    })
    return { listId: newId, listName: finalName }
  }

  const targetId = destinationListId || LIST_IDS.LOVE
  await addListMusics(targetId, tracks, settingState.setting['list.addMusicLocationType'])
  return { listId: targetId, listName }
}

export interface ImportFromLinkParams {
  rawInput: string
  selectedPlatform: PlaylistPlatformId
  targetSource: MatchTargetSource
  destinationListId: string
  customPlaylistName?: string
  onProgress?: (progress: ImportProgress) => void
  cancelToken?: ImportCancelToken
}

export const importPlaylistFromLink = async({
  rawInput,
  selectedPlatform,
  targetSource,
  destinationListId,
  customPlaylistName = '',
  onProgress,
  cancelToken,
}: ImportFromLinkParams): Promise<ImportResult> => {
  const detected = detectPlaylistInput(rawInput, selectedPlatform)
  if (!detected.normalizedInput) {
    throw new Error('请输入歌单分享链接、歌单 ID 或酷狗码')
  }
  if (!detected.platform) {
    throw new Error(
      detected.needsPlatformHint
        ? '检测到纯数字歌单 ID / 酷狗码，请先在上方选择对应平台'
        : '未能自动识别该链接所属平台，请手动选择平台后重试',
    )
  }

  const platform = detected.platform
  const normalized = detected.normalizedInput

  onProgress?.({
    stage: 'parsing',
    platform,
    current: 0,
    total: 0,
    matched: 0,
    failed: 0,
  })

  // 1) 原生 5 平台直导（保留原生音质信息 + 支持后续同步）
  if (isNativePlatform(platform)) {
    try {
      let parsedName = ''
      let allTracks: LX.Music.MusicInfoOnline[] = []
      let sourceListId = normalized

      if (platform === 'wy') {
        // 网易云优先走 GoMusic 实测的 v6/playlist/detail + 200 分片 v3/song/detail（彻底避开 linux/forward 报错）
        const wyData = await fetchNetEasePlaylistDirect(normalized, onProgress, cancelToken)
        parsedName = wyData.name
        allTracks = wyData.tracks
        sourceListId = wyData.sourceListId
      } else {
        try {
          const detail = await getListDetail(normalized, platform, 1, true)
          if (cancelToken?.cancelled) throw new Error('已取消导入')
          allTracks = await getListDetailAll(platform, normalized, false)
          if (cancelToken?.cancelled) throw new Error('已取消导入')
          const rawName = detail?.info?.name?.trim() ?? ''
          parsedName = rawName.length > 0 ? rawName : `${getPlatformLabel(platform)}歌单`
        } catch (sdkErr) {
          if (cancelToken?.cancelled) throw new Error('已取消导入')
          if (platform === 'tx') {
            const qqFallback = await fetchQQPlaylistFallback(normalized)
            parsedName = qqFallback.name
            allTracks = qqFallback.tracks
            sourceListId = qqFallback.sourceListId
          } else {
            throw sdkErr
          }
        }
      }

      if (!allTracks.length) {
        throw new Error('未能读取到歌曲，请检查歌单链接是否公开有效')
      }

      const finalName = customPlaylistName.trim() || parsedName

      onProgress?.({
        stage: 'saving',
        platform,
        playlistName: finalName,
        current: allTracks.length,
        total: allTracks.length,
        matched: allTracks.length,
        failed: 0,
      })

      const saved = await saveImportedTracks({
        tracks: allTracks,
        destinationListId,
        listName: finalName,
        nativeSource: platform,
        nativeSourceListId: sourceListId,
      })

      return {
        listId: saved.listId,
        listName: saved.listName,
        platform,
        totalParsed: allTracks.length,
        importedCount: allTracks.length,
        unmatchedTracks: [],
        cancelled: false,
        isNativeDirect: true,
      }
    } catch (err) {
      throw new Error(formatImportError(err))
    }
  }

  // 2) 波点音乐优先尝试酷我原生波点 SDK 直导（无需搜索匹配！）
  if (platform === 'bodian' && /playlistId=\d+/i.test(normalized) && /source=\d+/i.test(normalized)) {
    try {
      const detail = await getListDetail(normalized, 'kw', 1, true)
      const allTracks = await getListDetailAll('kw', normalized, false)
      if (!cancelToken?.cancelled && allTracks.length > 0) {
        const rawName = detail?.info?.name?.trim() ?? ''
        const parsedName = rawName.length > 0 ? rawName : '波点音乐歌单'
        const finalName = customPlaylistName.trim() || parsedName
        onProgress?.({
          stage: 'saving',
          platform: 'bodian',
          playlistName: finalName,
          current: allTracks.length,
          total: allTracks.length,
          matched: allTracks.length,
          failed: 0,
        })
        const saved = await saveImportedTracks({
          tracks: allTracks,
          destinationListId,
          listName: finalName,
          nativeSource: 'kw',
          nativeSourceListId: normalized,
        })
        return {
          listId: saved.listId,
          listName: saved.listName,
          platform: 'bodian',
          totalParsed: allTracks.length,
          importedCount: allTracks.length,
          unmatchedTracks: [],
          cancelled: false,
          isNativeDirect: true,
        }
      }
    } catch {
      // 原生波点通道失败时降级走波点公开接口 + 跨源匹配
    }
  }

  // 3) 外部平台（汽水 / 波点兜底 / Apple Music / Spotify）解析曲目 -> 跨源匹配
  let parsed: ParsedExternalPlaylist
  switch (platform) {
    case 'qishui':
      parsed = await parseQishuiPlaylist(normalized)
      break
    case 'bodian':
      parsed = await parseBodianPlaylist(normalized)
      break
    case 'applemusic':
      parsed = await parseAppleMusicPlaylist(normalized)
      break
    case 'spotify':
      parsed = await parseSpotifyPlaylist(normalized)
      break
  }

  if (cancelToken?.cancelled) {
    throw new Error('已取消导入')
  }

  const finalName = customPlaylistName.trim() || parsed.name

  onProgress?.({
    stage: 'matching',
    platform,
    playlistName: finalName,
    current: 0,
    total: parsed.tracks.length,
    matched: 0,
    failed: 0,
  })

  const { matched, unmatched } = await matchExternalTracks(
    parsed.tracks,
    targetSource,
    platform,
    finalName,
    onProgress,
    cancelToken,
  )

  if (!matched.length) {
    throw new Error(
      cancelToken?.cancelled
        ? '已取消导入'
        : `解析到 ${parsed.tracks.length} 首曲目，但在所选音源中未找到可匹配歌曲`,
    )
  }

  onProgress?.({
    stage: 'saving',
    platform,
    playlistName: finalName,
    current: parsed.tracks.length,
    total: parsed.tracks.length,
    matched: matched.length,
    failed: unmatched.length,
  })

  const saved = await saveImportedTracks({
    tracks: matched,
    destinationListId,
    listName: finalName,
  })

  return {
    listId: saved.listId,
    listName: saved.listName,
    platform,
    totalParsed: parsed.tracks.length,
    importedCount: matched.length,
    unmatchedTracks: unmatched,
    cancelled: Boolean(cancelToken?.cancelled),
    isNativeDirect: false,
  }
}

export interface ImportFromTextParams {
  rawText: string
  order: TextLineOrder
  targetSource: MatchTargetSource
  destinationListId: string
  customPlaylistName?: string
  onProgress?: (progress: ImportProgress) => void
  cancelToken?: ImportCancelToken
}

export const importPlaylistFromText = async({
  rawText,
  order,
  targetSource,
  destinationListId,
  customPlaylistName = '',
  onProgress,
  cancelToken,
}: ImportFromTextParams): Promise<ImportResult> => {
  const tracks = parseTextPlaylist(rawText, order)
  if (!tracks.length) {
    throw new Error('未识别到有效歌曲行，请按每行「歌名 - 歌手」格式输入')
  }

  const finalName = customPlaylistName.trim() || `文本导入歌单 ${new Date().toLocaleDateString()}`

  onProgress?.({
    stage: 'matching',
    platform: 'text',
    playlistName: finalName,
    current: 0,
    total: tracks.length,
    matched: 0,
    failed: 0,
  })

  const { matched, unmatched } = await matchExternalTracks(
    tracks,
    targetSource,
    'text',
    finalName,
    onProgress,
    cancelToken,
  )

  if (!matched.length) {
    throw new Error(
      cancelToken?.cancelled
        ? '已取消导入'
        : `共解析 ${tracks.length} 行，但未在所选音源中找到可匹配歌曲`,
    )
  }

  onProgress?.({
    stage: 'saving',
    platform: 'text',
    playlistName: finalName,
    current: tracks.length,
    total: tracks.length,
    matched: matched.length,
    failed: unmatched.length,
  })

  const saved = await saveImportedTracks({
    tracks: matched,
    destinationListId,
    listName: finalName,
  })

  return {
    listId: saved.listId,
    listName: saved.listName,
    platform: 'text',
    totalParsed: tracks.length,
    importedCount: matched.length,
    unmatchedTracks: unmatched,
    cancelled: Boolean(cancelToken?.cancelled),
    isNativeDirect: false,
  }
}
