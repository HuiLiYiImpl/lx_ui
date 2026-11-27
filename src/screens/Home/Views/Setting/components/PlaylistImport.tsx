import { memo, useCallback, useRef } from 'react'
import { View } from 'react-native'

import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { clipboardReadText, createStyle, toast } from '@/utils/tools'
import Button from './Button'
import PlaylistImportModal, { type PlaylistImportModalType } from './PlaylistImportModal'
import SubTitle from './SubTitle'

const SUPPORTED_BADGES = [
  '网易云',
  'QQ音乐',
  '酷狗 / 酷狗码',
  '酷我',
  '波点',
  '咪咕',
  '汽水音乐',
  'Apple Music',
  'Spotify',
  '纯文本',
] as const

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const modalRef = useRef<PlaylistImportModalType>(null)

  const handleOpen = useCallback(() => {
    modalRef.current?.show()
  }, [])

  const handleImportFromClipboard = useCallback(async() => {
    try {
      const text = (await clipboardReadText()).trim()
      if (!text) {
        toast(t('setting_playlist_import_clipboard_empty'))
        return
      }
      modalRef.current?.show(text)
    } catch {
      toast(t('setting_playlist_import_clipboard_empty'))
    }
  }, [t])

  const badgeBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(17, 18, 24, 0.05)'

  return (
    <>
      <SubTitle title={t('setting_playlist_import_title')}>
        <Text size={12.5} color={theme['c-550']} style={styles.desc}>
          {t('setting_playlist_import_desc')}
        </Text>
        <View style={styles.badgeWrap}>
          {SUPPORTED_BADGES.map(label => (
            <View key={label} style={[styles.badge, { backgroundColor: badgeBg }]}>
              <Text size={11} color={theme['c-600']} style={styles.badgeText}>{label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.btnRow}>
          <Button onPress={handleOpen}>{t('setting_playlist_import_btn')}</Button>
          <Button onPress={() => { void handleImportFromClipboard() }}>{t('setting_playlist_import_clipboard_btn')}</Button>
        </View>
      </SubTitle>
      <PlaylistImportModal ref={modalRef} />
    </>
  )
})

const styles = createStyle({
  desc: {
    lineHeight: 18,
    marginBottom: 8,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  badge: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  badgeText: {
    fontWeight: '500',
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
  },
})
