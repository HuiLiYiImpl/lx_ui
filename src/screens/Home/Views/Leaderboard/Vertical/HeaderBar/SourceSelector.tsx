import { memo, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import DorpDownMenu from '@/components/common/DorpDownMenu'
import { GlassSurface } from '@/components/common/GlassSurface'
import Text from '@/components/common/Text'
import { useSourceListI18n } from '@/components/SourceSelector'
import { useI18n } from '@/lang'
import leaderboardState, { type Source } from '@/store/leaderboard/state'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { getLeaderboardSetting } from '@/utils/data'

let activeSource: Source = leaderboardState.sources[0] ?? 'kw'
let sourceChangeHandler: ((source: Source) => void) | null = null
const listeners = new Set<(source: Source) => void>()

export const setActiveLeaderboardSource = (source: Source) => {
  if (activeSource === source) return
  activeSource = source
  listeners.forEach(fn => { fn(source) })
}

export const registerLeaderboardSourceHandler = (handler: ((source: Source) => void) | null) => {
  sourceChangeHandler = handler
}

/**
 * 排行榜右上角音乐源液态玻璃下拉选择器（与大标题同行，对齐参考图右上角 2025 v 胶囊样式）
 */
export const LeaderboardSourceDropdown = memo(() => {
  const [source, setSource] = useState<Source>(activeSource)
  const sourceNameType = useSettingValue('common.sourceNameType')
  const sources = useSourceListI18n(leaderboardState.sources)
  const theme = useTheme()
  const t = useI18n()

  useEffect(() => {
    listeners.add(setSource)
    void getLeaderboardSetting().then(({ source: saved }) => {
      activeSource = saved
      setSource(saved)
    })
    return () => {
      listeners.delete(setSource)
    }
  }, [])

  const inkColor = theme.isDark ? '#F5F5F7' : '#111218'

  return (
    <DorpDownMenu
      menus={sources}
      center
      fontSize={13.5}
      activeId={source}
      onPress={({ action }) => {
        if (action === 'all' || action === source) return
        setActiveLeaderboardSource(action)
        sourceChangeHandler?.(action)
      }}
    >
      <GlassSurface variant="pill" borderRadius={19} blurRadius={20} liveBlur style={styles.pill}>
        <View style={styles.inner}>
          <Text size={13.5} color={inkColor} numberOfLines={1} style={styles.label}>
            {t(`source_${sourceNameType}_${source}`)}
          </Text>
          <Svg width={13} height={13} viewBox="0 0 24 24">
            <Path d="M6 9L12 15L18 9" fill="none" stroke={inkColor} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </GlassSurface>
    </DorpDownMenu>
  )
})

const styles = StyleSheet.create({
  pill: {
    height: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontWeight: '700',
    letterSpacing: -0.2,
  },
})

export default LeaderboardSourceDropdown
