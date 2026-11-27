import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Progress, { ProgressPlain } from '@/components/player/Progress'
import Text from '@/components/common/Text'
import { COMPONENT_IDS } from '@/config/constant'
import { useBufferProgress } from '@/plugins/player'
import { usePageVisible } from '@/store/common/hook'
import { useProgress } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import Status from './Status'

export default function PlayInfo({ isHome }: { isHome: boolean }) {
  const [autoUpdate, setAutoUpdate] = useState(true)
  const { maxPlayTimeStr, nowPlayTimeStr, progress, maxPlayTime } = useProgress(autoUpdate)
  const buffered = useBufferProgress()
  const allowSeek = useSettingValue('common.allowProgressBarSeek')
  const theme = useTheme()

  usePageVisible([COMPONENT_IDS.home], useCallback((visible) => {
    if (isHome) setAutoUpdate(visible)
  }, [isHome]))

  const Bar = allowSeek ? Progress : ProgressPlain
  const timeColor = theme.isDark ? 'rgba(235, 235, 245, 0.50)' : 'rgba(17, 18, 24, 0.44)'

  return (
    <View style={styles.wrap}>
      <View style={styles.status}>
        <View style={styles.caption}><Status autoUpdate={autoUpdate} /></View>
        <Text size={9.5} color={timeColor} style={styles.time}>{nowPlayTimeStr} / {maxPlayTimeStr}</Text>
      </View>
      <View style={styles.track}>
        <Bar
          progress={progress}
          duration={maxPlayTime}
          buffered={buffered}
          paddingTop={3}
          accentColor={theme['c-primary']}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  caption: { flex: 1 },
  time: { fontVariant: ['tabular-nums'], fontWeight: '500' },
  track: {
    height: 6,
  },
})
