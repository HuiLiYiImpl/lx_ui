import { StyleSheet } from 'react-native'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { formatMusicName } from '@/utils/tools'

export default function Title() {
  const musicInfo = usePlayerMusicInfo()
  const nameFormat = useSettingValue('download.fileName')
  const theme = useTheme()
  const t = useI18n()

  const title = musicInfo.id && musicInfo.singer ? formatMusicName(nameFormat, musicInfo.name, musicInfo.singer) : musicInfo.name
  const color = theme.isDark ? '#F5F5F7' : '#111218'

  return <Text numberOfLines={1} size={13.5} color={color} style={styles.title}>{title || t('player_empty')}</Text>
}

const styles = StyleSheet.create({
  title: { fontWeight: '700', letterSpacing: -0.2 },
})
