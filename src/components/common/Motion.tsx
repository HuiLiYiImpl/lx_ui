import { memo, useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import Text from './Text'

// 动效参数集中管理（遵循 ui-motion-skill 时长分级与缓动曲线规范）
export const MOTION_DUR = {
  tap: 65,
  small: 180,
  exitFast: 150,
  panel: 260,
  sheet: 300,
  sheetExit: 220,
  page: 320,
} as const

export const MOTION_EASE = {
  out: Easing.bezier(0, 0, 0.2, 1),
  in: Easing.bezier(0.4, 0, 1, 1),
  inOut: Easing.bezier(0.4, 0, 0.2, 1),
  sheet: Easing.bezier(0.32, 0.72, 0, 1),
} as const

let cachedReduceMotion = false
let reduceMotionSubscribed = false
const reduceMotionListeners = new Set<(reduced: boolean) => void>()

const ensureReduceMotionListener = () => {
  if (reduceMotionSubscribed) return
  reduceMotionSubscribed = true
  void AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
    cachedReduceMotion = enabled
    reduceMotionListeners.forEach(fn => { fn(enabled) })
  }).catch(() => {})
  AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
    cachedReduceMotion = enabled
    reduceMotionListeners.forEach(fn => { fn(enabled) })
  })
}

export const useReducedMotion = () => {
  const [reduced, setReduced] = useState(cachedReduceMotion)
  useEffect(() => {
    ensureReduceMotionListener()
    reduceMotionListeners.add(setReduced)
    if (reduced !== cachedReduceMotion) setReduced(cachedReduceMotion)
    return () => {
      reduceMotionListeners.delete(setReduced)
    }
  }, [reduced])
  return reduced
}

export interface SpringPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>
  scaleTo?: number
  activeOpacity?: number
  children: React.ReactNode
}

/**
 * 触感按压回弹容器（按下 65ms 轻压，松开温和回弹，超调克制在 8% 以内）
 */
export const SpringPressable = memo(({
  style,
  scaleTo = 0.96,
  activeOpacity = 0.88,
  onPressIn,
  onPressOut,
  children,
  ...props
}: SpringPressableProps) => {
  const reducedMotion = useReducedMotion()
  const scale = useRef(new Animated.Value(1)).current
  const opacity = useRef(new Animated.Value(1)).current

  const handlePressIn: NonNullable<PressableProps['onPressIn']> = (event) => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: reducedMotion ? 1 : scaleTo,
        duration: MOTION_DUR.tap,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: activeOpacity,
        duration: MOTION_DUR.tap,
        useNativeDriver: true,
      }),
    ]).start()
    onPressIn?.(event)
  }

  const handlePressOut: NonNullable<PressableProps['onPressOut']> = (event) => {
    Animated.parallel([
      reducedMotion
        ? Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true })
        : Animated.spring(scale, {
          toValue: 1,
          speed: 26,
          bounciness: 5,
          useNativeDriver: true,
        }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 140,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
    ]).start()
    onPressOut?.(event)
  }

  return (
    <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut} {...props}>
      <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  )
})

/**
 * 播放 / 暂停成对图标平滑变形切换（旋转 + 缩放交叉过渡，避免生硬替换）
 */
export const AnimatedPlayPauseIcon = memo(({
  isPlaying,
  size = 20,
  color = '#FFFFFF',
}: {
  isPlaying: boolean
  size?: number
  color?: string
}) => {
  const reducedMotion = useReducedMotion()
  const progress = useRef(new Animated.Value(isPlaying ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(progress, {
      toValue: isPlaying ? 1 : 0,
      duration: reducedMotion ? 100 : MOTION_DUR.small,
      easing: MOTION_EASE.out,
      useNativeDriver: true,
    }).start()
  }, [isPlaying, progress, reducedMotion])

  const playOpacity = progress.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 0, 0] })
  const playScale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] })
  const playRotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '42deg'] })

  const pauseOpacity = progress.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 0, 1] })
  const pauseScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] })
  const pauseRotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['-42deg', '0deg'] })

  return (
    <View style={[styles.morphBox, { width: size, height: size }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.morphLayer,
          {
            opacity: playOpacity,
            transform: [{ scale: playScale }, { rotate: playRotate }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M7.6 5.2C6.8 4.74 5.8 5.32 5.8 6.24V17.76C5.8 18.68 6.8 19.26 7.6 18.8L17.9 13.04C18.72 12.58 18.72 11.42 17.9 10.96L7.6 5.2Z"
            fill={color}
          />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.morphLayer,
          {
            opacity: pauseOpacity,
            transform: [{ scale: pauseScale }, { rotate: pauseRotate }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={6.2} y={5} width={4.2} height={14} rx={1.6} fill={color} />
          <Rect x={13.6} y={5} width={4.2} height={14} rx={1.6} fill={color} />
        </Svg>
      </Animated.View>
    </View>
  )
})

export interface SegmentedOption<T extends string> {
  id: T
  label: string
}

export interface AnimatedSegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>
  activeId: T
  onChange: (id: T) => void
  trackColor: string
  pillColor: string
  activeTextColor: string
  inactiveTextColor: string
  fontSize?: number
  minHeight?: number
  style?: StyleProp<ViewStyle>
  accessibilityRole?: 'tab' | 'radio'
}

/**
 * 流动滑块分段控制器（选中指示胶囊平滑流向目标项，不瞬移）
 */
export function AnimatedSegmentedControl<T extends string>({
  options,
  activeId,
  onChange,
  trackColor,
  pillColor,
  activeTextColor,
  inactiveTextColor,
  fontSize = 12.5,
  minHeight = 32,
  style,
  accessibilityRole = 'tab',
}: AnimatedSegmentedControlProps<T>) {
  const reducedMotion = useReducedMotion()
  const [trackWidth, setTrackWidth] = useState(0)
  const translateX = useRef(new Animated.Value(0)).current
  const initialized = useRef(false)

  const activeIndex = Math.max(0, options.findIndex(o => o.id === activeId))
  const pad = 3
  const itemWidth = trackWidth > pad * 2 && options.length > 0
    ? (trackWidth - pad * 2) / options.length
    : 0

  useEffect(() => {
    if (itemWidth <= 0) return
    const targetX = activeIndex * itemWidth
    if (!initialized.current) {
      initialized.current = true
      translateX.setValue(targetX)
      return
    }
    if (reducedMotion) {
      Animated.timing(translateX, {
        toValue: targetX,
        duration: 120,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }).start()
    } else {
      Animated.spring(translateX, {
        toValue: targetX,
        speed: 24,
        bounciness: 4,
        useNativeDriver: true,
      }).start()
    }
  }, [activeIndex, itemWidth, reducedMotion, translateX])

  const handleLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    if (Math.abs(layout.width - trackWidth) > 0.5) {
      setTrackWidth(layout.width)
    }
  }

  return (
    <View
      onLayout={handleLayout}
      style={[styles.segTrack, { backgroundColor: trackColor }, style]}
    >
      {itemWidth > 0
        ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.segPill,
                {
                  width: itemWidth,
                  backgroundColor: pillColor,
                  transform: [{ translateX }],
                },
              ]}
            />
          )
        : null}
      {options.map(option => {
        const selected = option.id === activeId
        return (
          <Pressable
            key={option.id}
            accessibilityRole={accessibilityRole}
            accessibilityState={accessibilityRole === 'radio' ? { checked: selected } : { selected }}
            hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
            style={[styles.segOption, { minHeight }]}
            onPress={() => { if (!selected) onChange(option.id) }}
          >
            <Text
              size={fontSize}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              color={selected ? activeTextColor : inactiveTextColor}
              style={selected ? styles.segLabelActive : styles.segLabel}
            >{option.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const HEART_PATH = 'M12 20.45C11.73 20.45 11.46 20.36 11.24 20.19C8.21 17.85 3 13.48 3 8.88C3 5.79 5.42 3.5 8.32 3.5C9.99 3.5 11.48 4.32 12 5.42C12.52 4.32 14.01 3.5 15.68 3.5C18.58 3.5 21 5.79 21 8.88C21 13.48 15.79 17.85 12.76 20.19C12.54 20.36 12.27 20.45 12 20.45Z'

// 6 颗错峰阻力粒子（有来源、先快后慢、各自退场）
const SPARK_CONFIG = [
  { angle: -90, radius: 0.88, size: 4.5, delay: 0 },
  { angle: -28, radius: 0.80, size: 3.8, delay: 25 },
  { angle: 34, radius: 0.90, size: 4.2, delay: 15 },
  { angle: 92, radius: 0.78, size: 3.6, delay: 35 },
  { angle: 152, radius: 0.86, size: 4.2, delay: 10 },
  { angle: 212, radius: 0.82, size: 3.8, delay: 30 },
] as const

export interface AnimatedHeartProps {
  loved: boolean
  size?: number
  activeColor: string
  inactiveColor: string
}

/**
 * 点赞爆粒子心形交互：双层独立 SVG 绕开 Android fill 缓存问题；
 * 喜欢时实心弹出 + 光环外扩 + 6 颗不同半径/错峰的星芒粒子减速退场。
 */
export const AnimatedHeart = memo(({
  loved,
  size = 24,
  activeColor,
  inactiveColor,
}: AnimatedHeartProps) => {
  const reducedMotion = useReducedMotion()
  const filledScale = useRef(new Animated.Value(loved ? 1 : 0.25)).current
  const filledOpacity = useRef(new Animated.Value(loved ? 1 : 0)).current
  const outlineScale = useRef(new Animated.Value(loved ? 0.75 : 1)).current
  const outlineOpacity = useRef(new Animated.Value(loved ? 0 : 1)).current
  const ringProgress = useRef(new Animated.Value(0)).current
  const ringOpacity = useRef(new Animated.Value(0)).current
  const sparkValues = useRef(SPARK_CONFIG.map(() => new Animated.Value(0))).current
  const prevLoved = useRef(loved)

  useEffect(() => {
    if (prevLoved.current === loved) return
    prevLoved.current = loved

    if (loved) {
      if (reducedMotion) {
        filledScale.setValue(1)
        filledOpacity.setValue(1)
        outlineOpacity.setValue(0)
        return
      }
      filledScale.setValue(0.28)
      filledOpacity.setValue(1)
      ringProgress.setValue(0)
      ringOpacity.setValue(0.85)
      sparkValues.forEach(v => { v.setValue(0) })

      Animated.parallel([
        Animated.timing(outlineOpacity, {
          toValue: 0,
          duration: 110,
          easing: MOTION_EASE.out,
          useNativeDriver: true,
        }),
        Animated.timing(outlineScale, {
          toValue: 0.74,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.spring(filledScale, {
            toValue: 1.18,
            speed: 32,
            bounciness: 10,
            useNativeDriver: true,
          }),
          Animated.spring(filledScale, {
            toValue: 1,
            speed: 24,
            bounciness: 7,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(ringProgress, {
          toValue: 1,
          duration: 420,
          easing: MOTION_EASE.out,
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        ...sparkValues.map((val, i) =>
          Animated.sequence([
            Animated.delay(SPARK_CONFIG[i].delay),
            Animated.timing(val, {
              toValue: 1,
              duration: 420 + (i % 3) * 55,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
        ),
      ]).start()
    } else {
      outlineScale.setValue(reducedMotion ? 1 : 0.86)
      Animated.parallel([
        Animated.timing(filledOpacity, {
          toValue: 0,
          duration: reducedMotion ? 100 : MOTION_DUR.exitFast,
          easing: MOTION_EASE.in,
          useNativeDriver: true,
        }),
        Animated.timing(filledScale, {
          toValue: reducedMotion ? 1 : 0.52,
          duration: reducedMotion ? 100 : MOTION_DUR.exitFast,
          easing: MOTION_EASE.in,
          useNativeDriver: true,
        }),
        Animated.timing(outlineOpacity, {
          toValue: 1,
          duration: reducedMotion ? 100 : MOTION_DUR.small,
          easing: MOTION_EASE.out,
          useNativeDriver: true,
        }),
        Animated.spring(outlineScale, {
          toValue: 1,
          speed: 24,
          bounciness: 5,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [loved, filledOpacity, filledScale, outlineOpacity, outlineScale, reducedMotion, ringOpacity, ringProgress, sparkValues])

  const ringScale = ringProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1.85],
  })

  return (
    <View style={[styles.heartWrap, { width: size + 18, height: size + 18 }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.heartRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: activeColor,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      {SPARK_CONFIG.map((cfg, i) => {
        const val = sparkValues[i]
        const rad = (cfg.angle * Math.PI) / 180
        const dist = size * cfg.radius
        const tx = val.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(rad) * dist] })
        const ty = val.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(rad) * dist + 2.5] })
        const dotScale = val.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.2, 1.1, 0.05] })
        const dotOpacity = val.interpolate({ inputRange: [0, 0.12, 0.72, 1], outputRange: [0, 0.95, 0.65, 0] })
        return (
          <Animated.View
            key={cfg.angle}
            pointerEvents="none"
            style={[
              styles.sparkDot,
              {
                width: cfg.size,
                height: cfg.size,
                borderRadius: cfg.size / 2,
                backgroundColor: activeColor,
                opacity: dotOpacity,
                transform: [{ translateX: tx }, { translateY: ty }, { scale: dotScale }],
              },
            ]}
          />
        )
      })}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.heartLayer,
          {
            opacity: outlineOpacity,
            transform: [{ scale: outlineScale }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d={HEART_PATH}
            fill="none"
            stroke={inactiveColor}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.heartLayer,
          {
            opacity: filledOpacity,
            transform: [{ scale: filledScale }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d={HEART_PATH}
            fill={activeColor}
            stroke={activeColor}
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  )
})

const styles = StyleSheet.create({
  morphBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  morphLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    padding: 3,
    position: 'relative',
  },
  segPill: {
    position: 'absolute',
    left: 3,
    top: 3,
    bottom: 3,
    borderRadius: 8.5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segOption: {
    flex: 1,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  segLabel: {
    fontWeight: '500',
    textAlign: 'center',
  },
  segLabelActive: {
    fontWeight: '700',
    textAlign: 'center',
  },
  heartWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  sparkDot: {
    position: 'absolute',
  },
})
