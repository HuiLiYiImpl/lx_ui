import { memo, useEffect, useMemo, useRef } from 'react'
import { Animated, PanResponder, View } from 'react-native'
import { Navigation } from 'react-native-navigation'

import Header from './components/Header'
import Backdrop from './components/Backdrop'
import ArcCover from './components/ArcCover'
import LyricPreview from './components/LyricPreview'
import ControlBar from './components/ControlBar'
import MoreBtn from './Player/components/MoreBtn'
import Text from '@/components/common/Text'
import { MOTION_DUR, MOTION_EASE } from '@/components/common/Motion'
import commonState from '@/store/common/state'
import { usePlayerMusicInfo, useProgress } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { useWindowSize } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'

const Title = memo(() => {
  const theme = useTheme()
  const musicInfo = usePlayerMusicInfo()

  return (
    <View style={styles.title}>
      <Text size={18} numberOfLines={1} style={styles.titleText}>{musicInfo.name}</Text>
      <Text size={13.5} numberOfLines={1} color={theme['c-550']} style={styles.artistText}>{musicInfo.singer}</Text>
    </View>
  )
})

// 将高频播放进度订阅隔离在封面弧形进度组件内，避免整页随进度每秒重渲染导致入场掉帧
const ProgressArcCover = memo(({ size, pic }: { size: number, pic?: string | null }) => {
  const { progress, nowPlayTimeStr, maxPlayTimeStr, maxPlayTime } = useProgress()
  return (
    <ArcCover
      size={size}
      progress={progress}
      duration={maxPlayTime}
      pic={pic}
      nowTime={nowPlayTimeStr}
      maxTime={maxPlayTimeStr}
    />
  )
})

export default memo(() => {
  const { width, height } = useWindowSize()
  const musicInfo = usePlayerMusicInfo()
  const dragY = useRef(new Animated.Value(0)).current
  const dismissing = useRef(false)

  const coverSize = Math.min(width * 0.55, height * 0.29)

  useEffect(() => {
    screenkeepAwake()
    return () => {
      screenUnkeepAwake()
    }
  }, [])

  // 播放页下滑收起手势（Player Collapse）：顶部区域 1:1 跟手下拉，超过阈值或快甩后顺势滑出底部
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => !dismissing.current && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
    onPanResponderMove: (_, g) => {
      const dy = g.dy < 0 ? g.dy * 0.12 : g.dy
      dragY.setValue(dy)
    },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 96 || g.vy > 0.65) {
        dismissing.current = true
        Animated.timing(dragY, {
          toValue: height || 800,
          duration: MOTION_DUR.sheetExit,
          easing: MOTION_EASE.in,
          useNativeDriver: true,
        }).start(() => {
          void Navigation.pop(commonState.componentIds.playDetail!, {
            animations: { pop: { enabled: false } },
          })
        })
      } else {
        Animated.spring(dragY, {
          toValue: 0,
          speed: 22,
          bounciness: 5,
          useNativeDriver: true,
        }).start()
      }
    },
    onPanResponderTerminate: () => {
      Animated.spring(dragY, {
        toValue: 0,
        speed: 22,
        bounciness: 5,
        useNativeDriver: true,
      }).start()
    },
  }), [dragY, height])

  const sheetScale = dragY.interpolate({
    inputRange: [0, Math.max(height, 400)],
    outputRange: [1, 0.95],
    extrapolate: 'clamp',
  })

  return (
    <Animated.View style={[styles.root, { transform: [{ translateY: dragY }, { scale: sheetScale }] }]}>
      <Backdrop pic={musicInfo.pic} />
      <View {...panResponder.panHandlers}>
        <Header />
        <Title />
      </View>
      <View style={styles.content}>
        <ProgressArcCover size={coverSize} pic={musicInfo.pic} />
        <LyricPreview />
        <MoreBtn />
        <ControlBar />
      </View>
    </Animated.View>
  )
})

const styles = createStyle({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 6,
  },
  title: {
    alignItems: 'center',
    paddingLeft: 32,
    paddingRight: 32,
    paddingTop: 2,
    paddingBottom: 8,
    gap: 2,
  },
  titleText: {
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  artistText: {
    textAlign: 'center',
    fontWeight: '500',
  },
})
