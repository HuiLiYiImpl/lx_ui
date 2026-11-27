import { memo, useCallback, useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { collectMusic, playNext, playPrev, togglePlay, uncollectMusic } from '@/core/player/player'
import { getListMusics } from '@/core/list'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { LIST_IDS } from '@/config/constant'
import { createStyle, shareMusic } from '@/utils/tools'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { AnimatedHeart, AnimatedPlayPauseIcon, SpringPressable } from '@/components/common/Motion'

const normalizeMusicInfo = () => {
  const info = playerState.playMusicInfo.musicInfo
  if (!info) return null
  return 'progress' in info ? info.metadata.musicInfo : info
}

export default memo(() => {
  const theme = useTheme()
  const isPlay = useIsPlay()
  const musicInfo = usePlayerMusicInfo()
  const [loved, setLoved] = useState(false)

  const syncLoved = useCallback(() => {
    const info = normalizeMusicInfo()
    if (!info) {
      setLoved(false)
      return
    }
    void getListMusics(LIST_IDS.LOVE).then(list => {
      const current = normalizeMusicInfo()
      if (!current || current.id !== info.id) return
      setLoved(list.some(music => music.id === info.id))
    })
  }, [])

  useEffect(() => {
    syncLoved()
  }, [musicInfo.id, syncLoved])

  useEffect(() => {
    const handleListChange = (ids: string[]) => {
      if (ids.includes(LIST_IDS.LOVE)) syncLoved()
    }
    global.app_event.on('myListMusicUpdate', handleListChange)
    return () => {
      global.app_event.off('myListMusicUpdate', handleListChange)
    }
  }, [syncLoved])

  const handleLove = useCallback(() => {
    if (!normalizeMusicInfo()) return
    if (loved) {
      setLoved(false)
      uncollectMusic()
    } else {
      setLoved(true)
      collectMusic()
    }
  }, [loved])

  const handleShare = useCallback(() => {
    const info = normalizeMusicInfo()
    if (!info) return
    shareMusic(settingState.setting['common.shareType'], settingState.setting['download.fileName'], info)
  }, [])

  const sideTint = theme.isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.52)'

  return (
    <View style={styles.container}>
      <Pressable accessibilityRole="button" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} onPress={handleLove}>
        <GlassSurface variant="circle" borderRadius={22} liveBlur={false} tintColor={sideTint} glowColor={theme['c-primary']} glowIntensity={loved ? 0.65 : 0.34} style={styles.btn}>
          <AnimatedHeart loved={loved} size={23} activeColor={theme['c-primary']} inactiveColor={theme['c-550']} />
        </GlassSurface>
      </Pressable>

      <SpringPressable scaleTo={0.86} onPress={() => { void playPrev() }}>
        <GlassSurface variant="circle" borderRadius={22} liveBlur={false} tintColor={sideTint} glowColor={theme['c-primary']} glowIntensity={0.38} style={styles.btn}>
          <Icon name="prevMusic" size={23} color={theme['c-font']} />
        </GlassSurface>
      </SpringPressable>

      <SpringPressable scaleTo={0.90} activeOpacity={0.92} onPress={togglePlay}>
        <GlassSurface
          variant="circle"
          borderRadius={32}
          liveBlur={false}
          tintColor={theme['c-primary-dark-200']}
          borderColor="rgba(255, 255, 255, 0.24)"
          highlightColor="rgba(255, 255, 255, 0.62)"
          glowColor={theme['c-primary']}
          glowIntensity={0.90}
          style={styles.play}
        >
          <AnimatedPlayPauseIcon isPlaying={isPlay} size={26} color={theme.isDark ? theme['c-000'] : '#FFFFFF'} />
        </GlassSurface>
      </SpringPressable>

      <SpringPressable scaleTo={0.86} onPress={() => { void playNext() }}>
        <GlassSurface variant="circle" borderRadius={22} liveBlur={false} tintColor={sideTint} glowColor={theme['c-primary']} glowIntensity={0.38} style={styles.btn}>
          <Icon name="nextMusic" size={23} color={theme['c-font']} />
        </GlassSurface>
      </SpringPressable>

      <SpringPressable scaleTo={0.86} onPress={handleShare}>
        <GlassSurface variant="circle" borderRadius={22} liveBlur={false} tintColor={sideTint} glowColor={theme['c-primary']} glowIntensity={0.34} style={styles.btn}>
          <Icon name="share" size={20} color={theme['c-550']} />
        </GlassSurface>
      </SpringPressable>
    </View>
  )
})

const styles = createStyle({
  container: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 24,
    paddingRight: 24,
    paddingTop: 6,
    paddingBottom: 12,
  },
  btn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
