import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

import Dialog, { type DialogType } from '@/components/common/Dialog'
import { GlassSurface } from '@/components/common/GlassSurface'
import { AnimatedSegmentedControl, SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { setNavActiveId } from '@/core/common'
import { setActiveList } from '@/core/list'
import {
  detectPlaylistInput,
  getPlatformLabel,
  importPlaylistFromLink,
  importPlaylistFromText,
  MATCH_SOURCE_OPTIONS,
  parseTextPlaylist,
  PLAYLIST_PLATFORMS,
  type ImportCancelToken,
  type ImportProgress,
  type ImportResult,
  type MatchTargetSource,
  type PlaylistPlatformId,
  type TextLineOrder,
} from '@/core/playlistImport'
import { useI18n } from '@/lang'
import { useMyList } from '@/store/list/hook'
import { useTheme } from '@/store/theme/hook'
import { setSpText } from '@/utils/pixelRatio'
import { clipboardReadText, clipboardWriteText, createStyle, toast } from '@/utils/tools'

type ImportMode = 'link' | 'text'

const MODE_OPTIONS = [
  { id: 'link' as const, label: '链接 / 酷狗码' },
  { id: 'text' as const, label: '纯文本歌单' },
]

const TEXT_ORDER_OPTIONS: ReadonlyArray<{ id: TextLineOrder, label: string }> = [
  { id: 'title_artist', label: '歌名 - 歌手' },
  { id: 'artist_title', label: '歌手 - 歌名' },
]

export interface PlaylistImportModalType {
  show: (initialInput?: string) => void
}

const isLikelyPlainTextList = (text: string): boolean => {
  const trimmed = text.trim()
  if (!trimmed) return false
  if (/https?:\/\//i.test(trimmed) || /spotify:playlist:/i.test(trimmed) || /gcid_\w+/i.test(trimmed)) return false
  const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  return lines.length >= 2
}

export default forwardRef<PlaylistImportModalType, {}>((_props, ref) => {
  const theme = useTheme()
  const t = useI18n()
  const myLists = useMyList()
  const dialogRef = useRef<DialogType>(null)
  const cancelTokenRef = useRef<ImportCancelToken>({ cancelled: false })

  const [mounted, setMounted] = useState(false)
  const [mode, setMode] = useState<ImportMode>('link')
  const [selectedPlatform, setSelectedPlatform] = useState<PlaylistPlatformId>('auto')
  const [linkInput, setLinkInput] = useState('')
  const [textInput, setTextInput] = useState('')
  const [textOrder, setTextOrder] = useState<TextLineOrder>('title_artist')
  const [targetSource, setTargetSource] = useState<MatchTargetSource>('auto')
  const [destinationListId, setDestinationListId] = useState<string>('__new__')
  const [customName, setCustomName] = useState('')

  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const openModal = useCallback((initialInput?: string) => {
    setErrorMsg('')
    setResult(null)
    setProgress(null)
    if (typeof initialInput === 'string' && initialInput.trim()) {
      const cleaned = initialInput.trim()
      if (isLikelyPlainTextList(cleaned)) {
        setMode('text')
        setTextInput(cleaned)
      } else {
        setMode('link')
        setSelectedPlatform('auto')
        setLinkInput(cleaned)
      }
    }
    dialogRef.current?.setVisible(true)
  }, [])

  useImperativeHandle(ref, () => ({
    show(initialInput?: string) {
      if (mounted) {
        openModal(initialInput)
      } else {
        setMounted(true)
        requestAnimationFrame(() => {
          openModal(initialInput)
        })
      }
    },
  }), [mounted, openModal])

  const detected = useMemo(
    () => detectPlaylistInput(linkInput, selectedPlatform),
    [linkInput, selectedPlatform],
  )

  const parsedTextCount = useMemo(
    () => (mode === 'text' ? parseTextPlaylist(textInput, textOrder).length : 0),
    [mode, textInput, textOrder],
  )

  const needsCrossSourceMatch = useMemo(() => {
    if (mode === 'text') return true
    if (selectedPlatform !== 'auto') {
      return !['wy', 'tx', 'kg', 'kw', 'mg'].includes(selectedPlatform) && !detected.isNativeDirect
    }
    return detected.platform != null && !detected.isNativeDirect
  }, [detected.isNativeDirect, detected.platform, mode, selectedPlatform])

  const destinationOptions = useMemo(() => {
    return [
      { id: '__new__', name: '+ 新建歌单' },
      ...myLists.map(l => ({ id: l.id, name: l.name })),
    ]
  }, [myLists])

  const handlePaste = useCallback(async() => {
    try {
      const clip = (await clipboardReadText()).trim()
      if (!clip) {
        toast(t('setting_playlist_import_clipboard_empty'))
        return
      }
      setErrorMsg('')
      if (mode === 'link') {
        if (isLikelyPlainTextList(clip)) {
          setMode('text')
          setTextInput(clip)
        } else {
          setLinkInput(clip)
        }
      } else {
        setTextInput(clip)
      }
    } catch {
      toast(t('setting_playlist_import_clipboard_empty'))
    }
  }, [mode, t])

  const handleClearInput = useCallback(() => {
    setErrorMsg('')
    if (mode === 'link') setLinkInput('')
    else setTextInput('')
  }, [mode])

  const handleStartImport = useCallback(async() => {
    if (importing) return
    Keyboard.dismiss()
    setErrorMsg('')
    setResult(null)

    const token: ImportCancelToken = { cancelled: false }
    cancelTokenRef.current = token
    setImporting(true)
    setProgress({
      stage: mode === 'link' ? 'parsing' : 'matching',
      current: 0,
      total: mode === 'text' ? parsedTextCount : 0,
      matched: 0,
      failed: 0,
    })

    try {
      const importRes = mode === 'link'
        ? await importPlaylistFromLink({
          rawInput: linkInput,
          selectedPlatform,
          targetSource,
          destinationListId,
          customPlaylistName: customName,
          onProgress: setProgress,
          cancelToken: token,
        })
        : await importPlaylistFromText({
          rawText: textInput,
          order: textOrder,
          targetSource,
          destinationListId,
          customPlaylistName: customName,
          onProgress: setProgress,
          cancelToken: token,
        })

      setResult(importRes)
      toast(`已导入 ${importRes.importedCount} 首歌曲`)
    } catch (err: any) {
      const message = err instanceof Error ? err.message : String(err || '歌单导入失败，请稍后重试')
      setErrorMsg(message)
    } finally {
      setImporting(false)
    }
  }, [
    customName,
    destinationListId,
    importing,
    linkInput,
    mode,
    parsedTextCount,
    selectedPlatform,
    targetSource,
    textInput,
    textOrder,
  ])

  const handleCancelImport = useCallback(() => {
    cancelTokenRef.current.cancelled = true
    toast('正在中止，已匹配的曲目将自动保留...')
  }, [])

  const handleResetForMore = useCallback(() => {
    setResult(null)
    setProgress(null)
    setErrorMsg('')
    setLinkInput('')
    setTextInput('')
    setCustomName('')
  }, [])

  const handleViewImportedList = useCallback(() => {
    if (!result) return
    const targetId = result.listId
    dialogRef.current?.setVisible(false)
    setActiveList(targetId)
    setNavActiveId('nav_love')
  }, [result])

  const handleCopyUnmatched = useCallback(() => {
    if (!result?.unmatchedTracks.length) return
    const lines = result.unmatchedTracks.map(item => (item.singer ? `${item.name} - ${item.singer}` : item.name))
    clipboardWriteText(lines.join('\n'))
    toast('已复制未匹配曲目列表')
  }, [result])

  const handleDialogHide = useCallback(() => {
    Keyboard.dismiss()
    if (importing) {
      cancelTokenRef.current.cancelled = true
    }
  }, [importing])

  if (!mounted) return null

  const activePillTextColor = theme.isDark ? theme['c-000'] : '#FFFFFF'
  const surfaceTint = theme.isDark ? 'rgba(34, 36, 50, 0.72)' : 'rgba(255, 255, 255, 0.78)'
  const inputBg = theme.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(17, 18, 24, 0.045)'
  const inputBorder = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(17, 18, 24, 0.10)'
  const segTrackColor = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(17, 18, 24, 0.06)'
  const segPillColor = theme.isDark ? 'rgba(255, 255, 255, 0.18)' : '#FFFFFF'

  const progressRatio = progress && progress.total > 0
    ? Math.min(1, Math.max(0.03, progress.current / progress.total))
    : 0

  const renderForm = () => (
    <>
      <AnimatedSegmentedControl
        options={MODE_OPTIONS}
        activeId={mode}
        onChange={nextMode => {
          setMode(nextMode)
          setErrorMsg('')
        }}
        trackColor={segTrackColor}
        pillColor={segPillColor}
        activeTextColor={theme['c-font']}
        inactiveTextColor={theme['c-550']}
        fontSize={13}
        minHeight={34}
        style={styles.segment}
      />

      {mode === 'link'
        ? (
            <>
              <Text size={12.5} color={theme['c-550']} style={styles.fieldLabel}>选择平台（默认自动识别链接）</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.chipsRow}
              >
                {PLAYLIST_PLATFORMS.map(item => {
                  const selected = selectedPlatform === item.id
                  return (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.75}
                      onPress={() => {
                        setSelectedPlatform(item.id)
                        setErrorMsg('')
                      }}
                    >
                      <GlassSurface
                        variant="pill"
                        borderRadius={16}
                        liveBlur={false}
                        tintColor={selected ? theme['c-primary'] : surfaceTint}
                        borderColor={selected ? 'rgba(255, 255, 255, 0.28)' : undefined}
                        glowColor={theme['c-primary']}
                        glowIntensity={selected ? 0.68 : 0.24}
                        style={styles.chip}
                      >
                        <Text
                          size={12}
                          color={selected ? activePillTextColor : theme['c-600']}
                          style={selected ? styles.chipTextActive : styles.chipText}
                        >{item.shortLabel}</Text>
                      </GlassSurface>
                    </TouchableOpacity>
                  )
                })}
              </ScrollView>

              <View style={styles.inputHeader}>
                <View style={styles.detectWrap}>
                  {linkInput.trim().length > 0
                    ? (
                        detected.platform
                          ? (
                              <View style={[styles.badge, { backgroundColor: theme.isDark ? 'rgba(91, 90, 247, 0.22)' : 'rgba(91, 90, 247, 0.12)' }]}>
                                <Text size={11.5} color={theme['c-primary-dark-100']} numberOfLines={1} style={styles.badgeText}>
                                  {`已识别：${getPlatformLabel(detected.platform)} · ${detected.isNativeDirect ? '原生直导' : '跨源匹配'}`}
                                </Text>
                              </View>
                            )
                          : (
                              <View style={[styles.badge, { backgroundColor: theme.isDark ? 'rgba(245, 158, 11, 0.20)' : 'rgba(245, 158, 11, 0.14)' }]}>
                                <Text size={11.5} color={theme.isDark ? '#FBBF24' : '#B45309'} numberOfLines={1} style={styles.badgeText}>
                                  {detected.needsPlatformHint ? '纯数字 ID，请先选择上方平台' : '未识别平台，可手动选择上方平台'}
                                </Text>
                              </View>
                            )
                      )
                    : (
                        <Text size={12.5} color={theme['c-550']} style={styles.fieldLabelInline}>歌单分享文案 / 链接 / 酷狗码</Text>
                      )}
                </View>
                <View style={styles.inputTools}>
                  <TouchableOpacity activeOpacity={0.7} onPress={() => { void handlePaste() }} style={[styles.miniTool, { backgroundColor: inputBg }]}>
                    <Text size={11.5} color={theme['c-primary-dark-100']} style={styles.miniToolText}>粘贴</Text>
                  </TouchableOpacity>
                  {linkInput.length > 0
                    ? (
                        <TouchableOpacity activeOpacity={0.7} onPress={handleClearInput} style={[styles.miniTool, { backgroundColor: inputBg }]}>
                          <Text size={11.5} color={theme['c-550']} style={styles.miniToolText}>清空</Text>
                        </TouchableOpacity>
                      )
                    : null}
                </View>
              </View>

              <View style={[styles.textAreaWrap, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <TextInput
                  multiline
                  value={linkInput}
                  onChangeText={val => {
                    setLinkInput(val)
                    if (errorMsg) setErrorMsg('')
                  }}
                  placeholder={'直接粘贴 App 分享口令、链接或酷狗码\n支持：网易云 / QQ / 酷狗 / 酷我 / 波点 / 咪咕 / 汽水 / Apple Music / Spotify'}
                  placeholderTextColor={theme['c-400']}
                  textAlignVertical="top"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.textArea, { color: theme['c-font'], fontSize: setSpText(13) }]}
                />
              </View>
              <Text size={11.5} color={theme['c-450']} style={styles.helperTip}>
                支持整段 App 分享文案自动提取链接；网易云私密歌单支持在链接后追加 ###MUSIC_U
              </Text>
            </>
          )
        : (
            <>
              <View style={styles.inputHeader}>
                <View style={styles.orderRow}>
                  {TEXT_ORDER_OPTIONS.map(opt => {
                    const selected = textOrder === opt.id
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        activeOpacity={0.75}
                        onPress={() => { setTextOrder(opt.id) }}
                        style={[
                          styles.miniChip,
                          {
                            backgroundColor: selected
                              ? theme['c-primary']
                              : inputBg,
                          },
                        ]}
                      >
                        <Text
                          size={11.5}
                          color={selected ? activePillTextColor : theme['c-600']}
                          style={styles.miniToolText}
                        >{opt.label}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
                <View style={styles.inputTools}>
                  {parsedTextCount > 0
                    ? (
                        <Text size={11.5} color={theme['c-primary-dark-100']} style={styles.countTag}>
                          {`${parsedTextCount} 首`}
                        </Text>
                      )
                    : null}
                  <TouchableOpacity activeOpacity={0.7} onPress={() => { void handlePaste() }} style={[styles.miniTool, { backgroundColor: inputBg }]}>
                    <Text size={11.5} color={theme['c-primary-dark-100']} style={styles.miniToolText}>粘贴</Text>
                  </TouchableOpacity>
                  {textInput.length > 0
                    ? (
                        <TouchableOpacity activeOpacity={0.7} onPress={handleClearInput} style={[styles.miniTool, { backgroundColor: inputBg }]}>
                          <Text size={11.5} color={theme['c-550']} style={styles.miniToolText}>清空</Text>
                        </TouchableOpacity>
                      )
                    : null}
                </View>
              </View>

              <View style={[styles.textAreaWrap, styles.textAreaTall, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <TextInput
                  multiline
                  value={textInput}
                  onChangeText={val => {
                    setTextInput(val)
                    if (errorMsg) setErrorMsg('')
                  }}
                  placeholder={'每行一首歌曲，自动去除序号：\n1. 晴天 - 周杰伦\n2. 稻香 - 周杰伦\n3. 夜曲 - 周杰伦'}
                  placeholderTextColor={theme['c-400']}
                  textAlignVertical="top"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.textArea, styles.textAreaTallInput, { color: theme['c-font'], fontSize: setSpText(13) }]}
                />
              </View>
            </>
          )}

      {needsCrossSourceMatch
        ? (
            <View style={styles.optionGroup}>
              <Text size={12.5} color={theme['c-550']} style={styles.fieldLabel}>跨源匹配音源（外站 / 文本歌单）</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.chipsRow}
              >
                {MATCH_SOURCE_OPTIONS.map(opt => {
                  const selected = targetSource === opt.id
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.75}
                      onPress={() => { setTargetSource(opt.id) }}
                    >
                      <GlassSurface
                        variant="pill"
                        borderRadius={16}
                        liveBlur={false}
                        tintColor={selected ? theme['c-primary'] : surfaceTint}
                        glowColor={theme['c-primary']}
                        glowIntensity={selected ? 0.65 : 0.22}
                        style={styles.chip}
                      >
                        <Text
                          size={12}
                          color={selected ? activePillTextColor : theme['c-600']}
                          style={selected ? styles.chipTextActive : styles.chipText}
                        >{opt.label}</Text>
                      </GlassSurface>
                    </TouchableOpacity>
                  )
                })}
              </ScrollView>
            </View>
          )
        : null}

      <View style={styles.optionGroup}>
        <Text size={12.5} color={theme['c-550']} style={styles.fieldLabel}>保存到列表</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chipsRow}
        >
          {destinationOptions.map(dest => {
            const selected = destinationListId === dest.id
            return (
              <TouchableOpacity
                key={dest.id}
                activeOpacity={0.75}
                onPress={() => { setDestinationListId(dest.id) }}
              >
                <GlassSurface
                  variant="pill"
                  borderRadius={16}
                  liveBlur={false}
                  tintColor={selected ? theme['c-primary'] : surfaceTint}
                  glowColor={theme['c-primary']}
                  glowIntensity={selected ? 0.65 : 0.22}
                  style={styles.chip}
                >
                  <Text
                    size={12}
                    numberOfLines={1}
                    color={selected ? activePillTextColor : theme['c-600']}
                    style={selected ? styles.chipTextActive : styles.chipText}
                  >{dest.name}</Text>
                </GlassSurface>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {destinationListId === '__new__'
        ? (
            <View style={[styles.singleInputWrap, { backgroundColor: inputBg, borderColor: inputBorder }]}>
              <TextInput
                value={customName}
                onChangeText={setCustomName}
                placeholder="自定义歌单名称（留空则自动使用原歌单名）"
                placeholderTextColor={theme['c-400']}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.singleInput, { color: theme['c-font'], fontSize: setSpText(13) }]}
              />
            </View>
          )
        : null}

      {errorMsg
        ? (
            <View style={[styles.errorBox, { backgroundColor: theme.isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.10)' }]}>
              <Text size={12} color={theme.isDark ? '#FCA5A5' : '#DC2626'}>{errorMsg}</Text>
            </View>
          )
        : null}

      <View style={styles.footerRow}>
        <View style={styles.footerBtnHalf}>
          <SpringPressable
            scaleTo={0.95}
            onPress={() => dialogRef.current?.setVisible(false)}
          >
            <GlassSurface
              variant="pill"
              borderRadius={15}
              liveBlur={false}
              tintColor={surfaceTint}
              glowColor={theme['c-primary']}
              glowIntensity={0.28}
              style={styles.footerBtnSurface}
            >
              <Text size={13.5} color={theme['c-600']} style={styles.footerBtnText}>取消</Text>
            </GlassSurface>
          </SpringPressable>
        </View>

        <View style={styles.footerBtnHalf}>
          <SpringPressable
            scaleTo={0.95}
            onPress={() => { void handleStartImport() }}
          >
            <GlassSurface
              variant="pill"
              borderRadius={15}
              liveBlur={false}
              tintColor={theme['c-primary']}
              borderColor="rgba(255, 255, 255, 0.28)"
              highlightColor="rgba(255, 255, 255, 0.60)"
              glowColor={theme['c-primary']}
              glowIntensity={0.78}
              style={styles.footerBtnSurface}
            >
              <Text size={13.5} color={activePillTextColor} style={styles.footerBtnTextPrimary}>开始导入</Text>
            </GlassSurface>
          </SpringPressable>
        </View>
      </View>
    </>
  )

  const renderProgress = () => {
    const stageText = progress?.stage === 'parsing'
      ? (progress.total > 0
          ? `正在读取歌单曲目 ${progress.current} / ${progress.total}`
          : '正在解析歌单信息与曲目列表...')
      : progress?.stage === 'saving'
        ? '正在写入本地歌单...'
        : `正在匹配曲目 ${progress?.current ?? 0} / ${progress?.total ?? 0}`

    return (
      <View style={styles.progressPanel}>
        <View style={styles.progressHeader}>
          <ActivityIndicator size="small" color={theme['c-primary']} />
          <Text size={14} color={theme['c-font']} style={styles.progressTitle}>{stageText}</Text>
        </View>

        {progress?.playlistName
          ? (
              <Text size={12.5} color={theme['c-550']} numberOfLines={1} style={styles.progressSub}>
                {`歌单：${progress.playlistName}`}
              </Text>
            )
          : null}

        {progress && progress.total > 0
          ? (
              <>
                <View style={[styles.progressTrack, { backgroundColor: inputBg }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.round(progressRatio * 100)}%`,
                        backgroundColor: theme['c-primary'],
                      },
                    ]}
                  />
                </View>
                <View style={styles.progressStats}>
                  <Text size={12} color={theme['c-primary-dark-100']} style={styles.statStrong}>
                    {`已匹配 ${progress.matched}`}
                  </Text>
                  <Text size={12} color={theme['c-500']}>
                    {`未匹配 ${progress.failed}`}
                  </Text>
                  <Text size={12} color={theme['c-500']}>
                    {`${Math.round(progressRatio * 100)}%`}
                  </Text>
                </View>
              </>
            )
          : null}

        {progress?.currentTrack
          ? (
              <Text size={11.5} color={theme['c-450']} numberOfLines={1} style={styles.currentTrack}>
                {`当前：${progress.currentTrack}`}
              </Text>
            )
          : null}

        <SpringPressable scaleTo={0.95} onPress={handleCancelImport} style={styles.cancelImportWrap}>
          <GlassSurface
            variant="pill"
            borderRadius={14}
            liveBlur={false}
            tintColor={surfaceTint}
            glowColor={theme['c-primary']}
            glowIntensity={0.32}
            style={styles.footerBtnSurface}
          >
            <Text size={13} color={theme['c-600']} style={styles.footerBtnText}>中止导入</Text>
          </GlassSurface>
        </SpringPressable>
      </View>
    )
  }

  const renderResult = () => {
    if (!result) return null
    return (
      <View style={styles.resultPanel}>
        <Text size={16} color={theme['c-font']} style={styles.resultTitle}>
          {result.cancelled ? '已中止导入（已保存部分歌曲）' : '歌单导入完成'}
        </Text>
        <Text size={13} color={theme['c-550']} numberOfLines={2} style={styles.resultName}>
          {`${getPlatformLabel(result.platform)} · ${result.listName}`}
        </Text>

        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, { backgroundColor: inputBg }]}>
            <Text size={18} color={theme['c-font']} style={styles.metricValue}>{result.totalParsed}</Text>
            <Text size={11.5} color={theme['c-500']}>解析曲目</Text>
          </View>
          <View style={[styles.metricCard, { backgroundColor: theme.isDark ? 'rgba(91, 90, 247, 0.22)' : 'rgba(91, 90, 247, 0.10)' }]}>
            <Text size={18} color={theme['c-primary-dark-100']} style={styles.metricValue}>{result.importedCount}</Text>
            <Text size={11.5} color={theme['c-primary-dark-100']}>成功导入</Text>
          </View>
          <View style={[styles.metricCard, { backgroundColor: inputBg }]}>
            <Text size={18} color={theme['c-600']} style={styles.metricValue}>{result.unmatchedTracks.length}</Text>
            <Text size={11.5} color={theme['c-500']}>未匹配</Text>
          </View>
        </View>

        {result.isNativeDirect
          ? (
              <Text size={12} color={theme['c-500']} style={styles.resultNote}>
                已采用原生音源直导，保留原平台歌曲元数据与音质信息
              </Text>
            )
          : null}

        {result.unmatchedTracks.length > 0
          ? (
              <View style={[styles.unmatchedBox, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <View style={styles.unmatchedHeader}>
                  <Text size={12} color={theme['c-550']} style={styles.statStrong}>
                    {`未匹配曲目 (${result.unmatchedTracks.length})`}
                  </Text>
                  <TouchableOpacity activeOpacity={0.7} onPress={handleCopyUnmatched}>
                    <Text size={12} color={theme['c-primary-dark-100']} style={styles.miniToolText}>复制列表</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView style={styles.unmatchedList} nestedScrollEnabled>
                  {result.unmatchedTracks.slice(0, 80).map((item, idx) => (
                    <Text key={`${item.name}_${idx}`} size={11.5} color={theme['c-500']} numberOfLines={1} style={styles.unmatchedRow}>
                      {`${idx + 1}. ${item.name}${item.singer ? ` - ${item.singer}` : ''}`}
                    </Text>
                  ))}
                </ScrollView>
              </View>
            )
          : null}

        <View style={styles.footerRow}>
          <View style={styles.footerBtnHalf}>
            <SpringPressable scaleTo={0.95} onPress={handleResetForMore}>
              <GlassSurface
                variant="pill"
                borderRadius={15}
                liveBlur={false}
                tintColor={surfaceTint}
                glowColor={theme['c-primary']}
                glowIntensity={0.30}
                style={styles.footerBtnSurface}
              >
                <Text size={13.5} color={theme['c-600']} style={styles.footerBtnText}>继续导入</Text>
              </GlassSurface>
            </SpringPressable>
          </View>

          <View style={styles.footerBtnHalf}>
            <SpringPressable scaleTo={0.95} onPress={handleViewImportedList}>
              <GlassSurface
                variant="pill"
                borderRadius={15}
                liveBlur={false}
                tintColor={theme['c-primary']}
                borderColor="rgba(255, 255, 255, 0.28)"
                highlightColor="rgba(255, 255, 255, 0.60)"
                glowColor={theme['c-primary']}
                glowIntensity={0.78}
                style={styles.footerBtnSurface}
              >
                <Text size={13.5} color={activePillTextColor} style={styles.footerBtnTextPrimary}>查看歌单</Text>
              </GlassSurface>
            </SpringPressable>
          </View>
        </View>
      </View>
    )
  }

  return (
    <Dialog
      ref={dialogRef}
      title={t('setting_playlist_import_title')}
      bgHide={!importing}
      keyHide={!importing}
      closeBtn={!importing}
      onHide={handleDialogHide}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {importing ? renderProgress() : result ? renderResult() : renderForm()}
      </ScrollView>
    </Dialog>
  )
})

const styles = createStyle({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  segment: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontWeight: '600',
    marginBottom: 6,
  },
  fieldLabelInline: {
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 3,
    paddingRight: 4,
    marginBottom: 8,
  },
  chip: {
    minHeight: 30,
    paddingHorizontal: 12,
    paddingVertical: 5,
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: 150,
  },
  chipText: {
    fontWeight: '500',
  },
  chipTextActive: {
    fontWeight: '700',
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 6,
    gap: 8,
  },
  detectWrap: {
    flex: 1,
    minWidth: 0,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontWeight: '600',
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniChip: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  inputTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countTag: {
    fontWeight: '700',
    marginRight: 2,
  },
  miniTool: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  miniToolText: {
    fontWeight: '600',
  },
  textAreaWrap: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    paddingVertical: 8,
    minHeight: 82,
  },
  textAreaTall: {
    minHeight: 116,
  },
  textArea: {
    minHeight: 66,
    maxHeight: 132,
    padding: 0,
    lineHeight: 19,
  },
  textAreaTallInput: {
    minHeight: 100,
    maxHeight: 170,
  },
  helperTip: {
    marginTop: 6,
    lineHeight: 16,
  },
  optionGroup: {
    marginTop: 10,
  },
  singleInputWrap: {
    marginTop: 4,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  singleInput: {
    height: 26,
    padding: 0,
  },
  errorBox: {
    marginTop: 10,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  footerBtnHalf: {
    flex: 1,
  },
  footerBtnSurface: {
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  footerBtnText: {
    fontWeight: '600',
  },
  footerBtnTextPrimary: {
    fontWeight: '700',
  },
  progressPanel: {
    paddingVertical: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressTitle: {
    fontWeight: '700',
    flex: 1,
  },
  progressSub: {
    marginTop: 8,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  statStrong: {
    fontWeight: '600',
  },
  currentTrack: {
    marginTop: 6,
  },
  cancelImportWrap: {
    marginTop: 16,
  },
  resultPanel: {
    paddingVertical: 6,
  },
  resultTitle: {
    fontWeight: '700',
  },
  resultName: {
    marginTop: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontWeight: '800',
  },
  resultNote: {
    marginTop: 10,
    lineHeight: 17,
  },
  unmatchedBox: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  unmatchedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  unmatchedList: {
    maxHeight: 120,
  },
  unmatchedRow: {
    lineHeight: 18,
  },
})
