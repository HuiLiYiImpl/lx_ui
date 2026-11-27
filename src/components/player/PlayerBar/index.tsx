import { memo, useCallback, useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { LIST_IDS } from '@/config/constant'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import { usePlayerMusicInfo } from '@/store/player/hook'
import playerState from '@/store/player/state'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { useKeyboard } from '@/utils/hooks'
import { GlassSurface } from '@/components/common/GlassSurface'
import { SpringPressable } from '@/components/common/Motion'
import { preloadBackdropPalette } from '@/screens/PlayDetail/Vertical/components/Backdrop'
import Pic from './components/Pic'
import Title from './components/Title'
import PlayInfo from './components/PlayInfo'
import ControlBtn from './components/ControlBtn'

export default memo(({ isHome = false }: { isHome?: boolean }) => {
  const { keyboardShown } = useKeyboard()
  const autoHidePlayBar = useSettingValue('common.autoHidePlayBar')
  const musicInfo = usePlayerMusicInfo()
  const theme = useTheme()

  // 后台预提取当前播放封面主色，确保点击弹出播放详情页时首帧零卡顿
  useEffect(() => {
    if (musicInfo.pic) {
      preloadBackdropPalette(musicInfo.pic, theme['c-primary'])
    }
  }, [musicInfo.pic, theme])

  const handleOpenPlayer = useCallback(() => {
    if (!musicInfo.id) return
    navigations.pushPlayDetailScreen(commonState.componentIds.home!)
  }, [musicInfo.id])

  const handleLongPress = useCallback(() => {
    if (!isHome) return
    const listId = playerState.playMusicInfo.listId
    if (!listId || listId === LIST_IDS.DOWNLOAD) return
    global.app_event.jumpListPosition()
  }, [isHome])

  if (autoHidePlayBar && keyboardShown) return null

  return (
    <SpringPressable
      accessibilityRole="button"
      scaleTo={0.98}
      activeOpacity={0.95}
      onPress={handleOpenPlayer}
      onLongPress={handleLongPress}
    >
      <GlassSurface variant="dock" borderRadius={999} blurRadius={24} liveBlur style={styles.capsule}>
        <Pic />
        <View style={styles.center}>
          <PlayInfo isHome={isHome} />
          <Title />
        </View>
        <View style={styles.controls}>
          <ControlBtn />
        </View>
      </GlassSurface>
    </SpringPressable>
  )
})

const styles = StyleSheet.create({
  capsule: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 9,
    paddingRight: 8,
    paddingVertical: 6,
    gap: 10,
  },
  center: { flex: 1, justifyContent: 'center', gap: 1 },
  controls: { flexDirection: 'row', alignItems: 'center' },
})
