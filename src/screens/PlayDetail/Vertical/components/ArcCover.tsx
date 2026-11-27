import { memo, useEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, View, type GestureResponderEvent } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { setVolume } from '@/plugins/player'
import { useIsPlay } from '@/store/player/hook'
import settingState from '@/store/setting/state'
import { useTheme } from '@/store/theme/hook'

interface Props {
  size: number
  progress: number
  duration: number
  pic?: string | null
  nowTime: string
  maxTime: string
}

const GAP = 18
const TOP = 10
const EDGE = 26
const clamp = (value: number) => Math.max(0, Math.min(1, value))

function changeVolume(step: number) {
  const current = settingState.setting['player.volume']
  const next = clamp(Math.round(current * 100 + step) / 100)
  if (current === next) return
  updateSetting({ 'player.volume': next })
  void setVolume(next)
}

export default memo(({ size, progress, duration, pic, nowTime, maxTime }: Props) => {
  const theme = useTheme()
  const t = useI18n()
  const isPlay = useIsPlay()
  const volumeBackground = theme['c-primary-dark-200']
  const volumeIcon = theme.isDark ? theme['c-000'] : '#FFFFFF'
  const [preview, setPreview] = useState<number>()
  const startPoint = useRef({ x: 0, y: 0, pageX: 0, pageY: 0 })
  const target = useRef(0)
  const coverScale = useRef(new Animated.Value(isPlay ? 1 : 0.92)).current

  useEffect(() => {
    Animated.spring(coverScale, {
      toValue: isPlay ? 1 : 0.92,
      speed: 14,
      bounciness: 6,
      useNativeDriver: true,
    }).start()
  }, [isPlay, coverScale])

  const radius = size / 2 + GAP
  const cx = EDGE + radius
  const cy = TOP + radius
  const width = cx * 2
  const stageHeight = Math.max(TOP + GAP + size, cy + 60)
  const current = clamp(preview ?? progress)
  const angle = Math.PI * (1 - current)
  const x = cx + radius * Math.cos(angle)
  const y = cy - radius * Math.sin(angle)
  const arc = `M ${EDGE} ${cy} A ${radius} ${radius} 0 0 1`

  const updatePreview = (event: GestureResponderEvent) => {
    const origin = startPoint.current
    const pointX = origin.x + event.nativeEvent.pageX - origin.pageX
    const pointY = origin.y + event.nativeEvent.pageY - origin.pageY
    target.current = 1 - Math.atan2(Math.max(0, cy - pointY), pointX - cx) / Math.PI
    setPreview(target.current)
  }

  return (
    <View style={styles.container}>
      <View style={{ width, height: stageHeight }}>
        <Animated.View pointerEvents="none" style={[styles.cover, {
          left: EDGE + GAP,
          top: TOP + GAP,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme['c-primary-light-900'],
          borderColor: theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.06)',
          transform: [{ scale: coverScale }],
        }]}>
          <Image url={pic} style={styles.image} />
        </Animated.View>
        <Svg pointerEvents="none" width={width} height={cy + 14} style={styles.drawing}>
          <Path d={`${arc} ${width - EDGE} ${cy}`} stroke={theme['c-primary-alpha-800']} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          {current > 0 ? <Path d={`${arc} ${x} ${y}`} stroke={theme['c-primary']} strokeWidth={4.5} fill="none" strokeLinecap="round" /> : null}
          <Circle cx={x} cy={y} r={preview !== undefined ? 8.5 : 7} fill={theme['c-content-background']} stroke={theme['c-primary']} strokeWidth={2.5} />
        </Svg>
        <View
          accessible={duration > 0}
          accessibilityRole="adjustable"
          accessibilityLabel={t('play_detail_progress')}
          accessibilityValue={{ min: 0, max: 100, now: Math.round(current * 100) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (duration <= 0) return
            const step = nativeEvent.actionName === 'increment' ? 5 : -5
            global.app_event.setProgress(clamp(progress + step / duration) * duration)
          }}
          style={[styles.drawing, { width, height: cy + 12 }]}
          onStartShouldSetResponder={({ nativeEvent: { locationX, locationY } }) => {
            const distance = Math.hypot(locationX - cx, locationY - cy)
            return duration > 0 && Math.abs(distance - radius) <= 22
          }}
          onResponderGrant={event => {
            const { locationX, locationY, pageX, pageY } = event.nativeEvent
            startPoint.current = { x: locationX, y: locationY, pageX, pageY }
            updatePreview(event)
          }}
          onResponderMove={updatePreview}
          onResponderRelease={event => {
            updatePreview(event)
            global.app_event.setProgress(target.current * duration)
            setPreview(undefined)
          }}
          onResponderTerminate={() => { setPreview(undefined) }}
        />
        <View style={[styles.volume, { left: 2, top: cy + 7 }]}>
          <SpringPressable accessibilityRole="button" accessibilityLabel={t('play_detail_volume_down')}
            scaleTo={0.86} hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }} onPress={() => { changeVolume(-5) }}>
            <GlassSurface
              variant="circle"
              borderRadius={14}
              liveBlur={false}
              tintColor={volumeBackground}
              borderColor="rgba(255, 255, 255, 0.24)"
              highlightColor="rgba(255, 255, 255, 0.60)"
              glowColor={theme['c-primary']}
              glowIntensity={0.72}
              style={styles.ear}
            >
              <Icon name="volume-low" rawSize={18} color={volumeIcon} />
            </GlassSurface>
          </SpringPressable>
        </View>
        <View style={[styles.volume, { right: 2, top: cy + 7 }]}>
          <SpringPressable accessibilityRole="button" accessibilityLabel={t('play_detail_volume_up')}
            scaleTo={0.86} hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }} onPress={() => { changeVolume(5) }}>
            <GlassSurface
              variant="circle"
              borderRadius={14}
              liveBlur={false}
              tintColor={volumeBackground}
              borderColor="rgba(255, 255, 255, 0.24)"
              highlightColor="rgba(255, 255, 255, 0.60)"
              glowColor={theme['c-primary']}
              glowIntensity={0.72}
              style={styles.ear}
            >
              <Icon name="volume-higt" rawSize={18} color={volumeIcon} />
            </GlassSurface>
          </SpringPressable>
        </View>
      </View>
      <View style={[styles.time, { width: width - EDGE * 2 }]}>
        <Text size={11.5} color={theme['c-550']} style={styles.digits}>{nowTime}</Text>
        <Text size={11.5} color={theme['c-550']} style={styles.digits}>{maxTime}</Text>
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  drawing: { position: 'absolute', top: 0, left: 0 },
  cover: {
    position: 'absolute',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  image: { width: '100%', height: '100%' },
  volume: { position: 'absolute', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  ear: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  digits: { fontVariant: ['tabular-nums'], fontWeight: '500' },
})
