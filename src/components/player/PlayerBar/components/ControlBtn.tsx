import { StyleSheet } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { AnimatedPlayPauseIcon, SpringPressable } from '@/components/common/Motion'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { useI18n } from '@/lang'
import { useIsPlay } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { useHorizontalMode } from '@/utils/hooks'

export default function ControlBtn() {
  const isHorizontalMode = useHorizontalMode()
  const isPlaying = useIsPlay()
  const theme = useTheme()
  const t = useI18n()
  const iconColor = theme.isDark ? '#F5F5F7' : '#111218'

  return (
    <>
      {isHorizontalMode ? (
        <SpringPressable accessibilityRole="button" accessibilityLabel={t('play_prev')}
          scaleTo={0.86} style={styles.button} onPress={() => { void playPrev() }}>
          <Icon name="prevMusic" color={iconColor} rawSize={19} />
        </SpringPressable>
      ) : null}
      <SpringPressable accessibilityRole="button" accessibilityLabel={t(isPlaying ? 'pause' : 'play')}
        scaleTo={0.86} style={styles.button} onPress={togglePlay}>
        <AnimatedPlayPauseIcon isPlaying={isPlaying} size={22} color={iconColor} />
      </SpringPressable>
      <SpringPressable accessibilityRole="button" accessibilityLabel={t('play_next')}
        scaleTo={0.86} style={styles.button} onPress={() => { void playNext() }}>
        <Icon name="nextMusic" color={iconColor} rawSize={21} />
      </SpringPressable>
    </>
  )
}

const styles = StyleSheet.create({
  button: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
})
