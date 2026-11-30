import { memo } from 'react'
import { View } from 'react-native'
import { GlassSurface } from '@/components/common/GlassSurface'
import { SpringPressable } from '@/components/common/Motion'

import { createStyle } from '@/utils/tools'
import { pop } from '@/navigation'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import Text from '@/components/common/Text'
import { handleCollect, handlePlay } from './listAction'
import songlistState from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useListInfo } from './state'

export default memo(() => {
  const theme = useTheme()
  const t = useI18n()
  const info = useListInfo()

  const back = () => {
    void pop(commonState.componentIds.songlistDetail!)
  }

  const handlePlayAll = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handlePlay(info.id, info.source, songlistState.listDetailInfo.list)
  }

  const handleCollection = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handleCollect(info.id, info.source, songlistState.listDetailInfo.info.name || info.name)
  }

  const inkColor = theme.isDark ? '#F5F5F7' : '#111218'
  const playTextColor = theme.isDark ? '#0D0E15' : '#FFFFFF'

  return (
    <View style={styles.container}>
      <View style={styles.flex}>
        <SpringPressable accessibilityRole="button" scaleTo={0.95} onPress={back}>
          <GlassSurface variant="pill" borderRadius={999} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.44} style={styles.controlBtn}>
            <Text style={styles.controlBtnText} color={inkColor}>{t('back')}</Text>
          </GlassSurface>
        </SpringPressable>
      </View>
      <View style={styles.flex}>
        <SpringPressable accessibilityRole="button" scaleTo={0.95} onPress={handlePlayAll}>
          <GlassSurface
            variant="pill"
            borderRadius={999}
            liveBlur={false}
            tintColor={theme['c-primary']}
            borderColor="rgba(255, 255, 255, 0.24)"
            highlightColor="rgba(255, 255, 255, 0.65)"
            glowColor={theme['c-primary']}
            glowIntensity={0.82}
            style={styles.controlBtn}
          >
            <Text style={styles.controlBtnText} color={playTextColor}>{t('play_all')}</Text>
          </GlassSurface>
        </SpringPressable>
      </View>
      <View style={styles.flex}>
        <SpringPressable accessibilityRole="button" scaleTo={0.95} onPress={handleCollection}>
          <GlassSurface variant="pill" borderRadius={999} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.44} style={styles.controlBtn}>
            <Text style={styles.controlBtnText} color={inkColor}>{t('collect_songlist')}</Text>
          </GlassSurface>
        </SpringPressable>
      </View>
    </View>
  )
})

const styles = createStyle({
  container: {
    flexDirection: 'row',
    width: '100%',
    flexGrow: 0,
    flexShrink: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  controlBtn: {
    minHeight: 42,
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  controlBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
  },
})
