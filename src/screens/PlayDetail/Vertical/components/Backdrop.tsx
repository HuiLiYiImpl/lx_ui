import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useReducedMotion } from '@/components/common/Motion'
import { useTheme } from '@/store/theme/hook'
import { useWindowSize } from '@/utils/hooks'
import { extractImageColors } from '@/utils/nativeModules/utils'

interface Props {
  pic?: string | null
}

type Palette = [string, string, string]

// JS 内存调色板缓存：配合 PlayerBar 预热，点开播放页首帧即可同步拿到真实封面主色
const MAX_PALETTE_CACHE = 64
const paletteCache = new Map<string, Palette>()
const pendingExtracts = new Set<string>()

const ORB_TEX_SIZE = 64
const VEIL_TEX_W = 16
const VEIL_TEX_H = 64

const hashString = (input: string) => {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

const hslToHex = (h: number, s: number, l: number) => {
  const hue = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0
  let g = 0
  let b = 0
  if (hue < 60) [r, g, b] = [c, x, 0]
  else if (hue < 120) [r, g, b] = [x, c, 0]
  else if (hue < 180) [r, g, b] = [0, c, x]
  else if (hue < 240) [r, g, b] = [0, x, c]
  else if (hue < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const buildFallbackPalette = (primary: string, pic?: string | null): Palette => {
  if (!pic) return [primary, '#7B78FF', '#45A8E8']
  const h = hashString(pic) % 360
  return [
    hslToHex(h, 0.68, 0.56),
    hslToHex(h + 44, 0.62, 0.54),
    hslToHex(h + 318, 0.58, 0.50),
  ]
}

const cachePalette = (pic: string, palette: Palette) => {
  if (paletteCache.size >= MAX_PALETTE_CACHE) {
    const firstKey = paletteCache.keys().next().value
    if (firstKey) paletteCache.delete(firstKey)
  }
  paletteCache.set(pic, palette)
}

const resolveColorsToPalette = (colors: string[], fallback: Palette): Palette => {
  if (colors.length >= 3) return [colors[0], colors[1], colors[2]]
  if (colors.length === 2) return [colors[0], colors[1], fallback[2]]
  if (colors.length === 1) return [colors[0], fallback[1], fallback[2]]
  return fallback
}

/**
 * 切歌时在后台静默预提取封面主色，确保点开播放详情页时 0 延迟命中内存缓存
 */
export const preloadBackdropPalette = (pic?: string | null, primary = '#5B5AF7') => {
  if (!pic || paletteCache.has(pic) || pendingExtracts.has(pic)) return
  pendingExtracts.add(pic)
  const fallback = buildFallbackPalette(primary, pic)
  void extractImageColors(pic).then(colors => {
    cachePalette(pic, resolveColorsToPalette(colors, fallback))
  }).finally(() => {
    pendingExtracts.delete(pic)
  })
}

const MeshOrb = memo(({
  id,
  color,
  opacity,
}: {
  id: string
  color: string
  opacity: number
}) => (
  <Svg width={ORB_TEX_SIZE} height={ORB_TEX_SIZE} viewBox="0 0 100 100">
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
        <Stop offset="48%" stopColor={color} stopOpacity={opacity * 0.55} />
        <Stop offset="100%" stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Rect width="100" height="100" fill={`url(#${id})`} />
  </Svg>
))

/**
 * 播放详情页流动色彩背景：
 * 1. 使用 64dp 小纹理 SVG + GPU 硬件放大与纹理缓存，避免 Android 首帧分配数十 MB 大位图造成弹出卡顿；
 * 2. 命中预提取缓存时首帧同步渲染真实主色，无转场中二次重绘；
 * 3. 转场交互结束后再启动三组非同步周期流动动画，保证入场 0 抢占。
 */
export default memo(({ pic }: Props) => {
  const theme = useTheme()
  const reducedMotion = useReducedMotion()
  const { width, height } = useWindowSize()
  const fallback = useMemo(() => buildFallbackPalette(theme['c-primary'], pic), [theme, pic])
  const [palette, setPalette] = useState<Palette>(() => (pic ? paletteCache.get(pic) : undefined) ?? fallback)
  const fade = useRef(new Animated.Value(1)).current

  const drift1 = useRef(new Animated.Value(0)).current
  const drift2 = useRef(new Animated.Value(0)).current
  const drift3 = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (reducedMotion) return
    let anims: Animated.CompositeAnimation[] = []
    let cancelled = false

    // 等待原生 push 滑入动画（280ms）结束后再启动三组背景流动循环，避免入场掉帧
    const timer = setTimeout(() => {
      if (cancelled) return
      const createLoop = (val: Animated.Value, duration: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.timing(val, {
              toValue: 1,
              duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(val, {
              toValue: 0,
              duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        )

      anims = [
        createLoop(drift1, 8500),
        createLoop(drift2, 11200),
        createLoop(drift3, 13800),
      ]
      anims.forEach(a => { a.start() })
    }, 300)

    return () => {
      cancelled = true
      clearTimeout(timer)
      anims.forEach(a => { a.stop() })
    }
  }, [drift1, drift2, drift3, reducedMotion])

  useEffect(() => {
    let active = true
    const applyPalette = (next: Palette, immediate = false) => {
      setPalette(prev => {
        if (prev[0] === next[0] && prev[1] === next[1] && prev[2] === next[2]) return prev
        if (!immediate) {
          fade.setValue(0.55)
          Animated.timing(fade, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start()
        }
        return next
      })
    }

    if (!pic) {
      applyPalette(fallback, true)
      return
    }

    const cached = paletteCache.get(pic)
    if (cached) {
      applyPalette(cached, true)
      return
    }

    const timer = setTimeout(() => {
      void extractImageColors(pic).then(colors => {
        const next = resolveColorsToPalette(colors, fallback)
        cachePalette(pic, next)
        if (!active) return
        applyPalette(next, false)
      })
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [pic, fallback, fade])

  const safeW = Math.max(width, 320)
  const safeH = Math.max(height, 560)
  const orbSize = Math.max(safeW, safeH) * 0.92
  const orbOpacity = theme.isDark ? 0.62 : 0.42
  const baseBg = theme.isDark ? '#101016' : '#F8F8FD'

  const orb1Ratio = orbSize / ORB_TEX_SIZE
  const orb2Ratio = (orbSize * 0.95) / ORB_TEX_SIZE
  const orb3Ratio = (orbSize * 0.90) / ORB_TEX_SIZE

  const orb1Style = useMemo(() => ({
    position: 'absolute' as const,
    width: ORB_TEX_SIZE,
    height: ORB_TEX_SIZE,
    left: orbSize * 0.22 - ORB_TEX_SIZE / 2,
    top: orbSize * 0.28 - ORB_TEX_SIZE / 2,
    transform: [
      { translateX: drift1.interpolate({ inputRange: [0, 1], outputRange: [-safeW * 0.08, safeW * 0.26] }) },
      { translateY: drift1.interpolate({ inputRange: [0, 1], outputRange: [-safeH * 0.04, safeH * 0.14] }) },
      { scale: drift1.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.95 * orb1Ratio, 1.14 * orb1Ratio, 0.98 * orb1Ratio] }) },
    ],
  }), [drift1, orb1Ratio, orbSize, safeH, safeW])

  const orb2Style = useMemo(() => ({
    position: 'absolute' as const,
    width: ORB_TEX_SIZE,
    height: ORB_TEX_SIZE,
    left: safeW - orbSize * 0.175 - ORB_TEX_SIZE / 2,
    top: safeH * 0.18 + orbSize * 0.475 - ORB_TEX_SIZE / 2,
    transform: [
      { translateX: drift2.interpolate({ inputRange: [0, 1], outputRange: [safeW * 0.06, -safeW * 0.28] }) },
      { translateY: drift2.interpolate({ inputRange: [0, 1], outputRange: [safeH * 0.08, -safeH * 0.12] }) },
      { scale: drift2.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1.08 * orb2Ratio, 0.92 * orb2Ratio, 1.12 * orb2Ratio] }) },
    ],
  }), [drift2, orb2Ratio, orbSize, safeH, safeW])

  const orb3Style = useMemo(() => ({
    position: 'absolute' as const,
    width: ORB_TEX_SIZE,
    height: ORB_TEX_SIZE,
    left: safeW * 0.06 + orbSize * 0.45 - ORB_TEX_SIZE / 2,
    top: safeH - orbSize * 0.15 - ORB_TEX_SIZE / 2,
    transform: [
      { translateX: drift3.interpolate({ inputRange: [0, 1], outputRange: [-safeW * 0.14, safeW * 0.18] }) },
      { translateY: drift3.interpolate({ inputRange: [0, 1], outputRange: [safeH * 0.04, -safeH * 0.16] }) },
      { scale: drift3.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.94 * orb3Ratio, 1.15 * orb3Ratio, 0.96 * orb3Ratio] }) },
    ],
  }), [drift3, orb3Ratio, orbSize, safeH, safeW])

  const veilStyle = useMemo(() => ({
    position: 'absolute' as const,
    width: VEIL_TEX_W,
    height: VEIL_TEX_H,
    left: (safeW - VEIL_TEX_W) / 2,
    top: (safeH - VEIL_TEX_H) / 2,
    transform: [
      { scaleX: (safeW + 4) / VEIL_TEX_W },
      { scaleY: (safeH + 4) / VEIL_TEX_H },
    ],
  }), [safeH, safeW])

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: baseBg, overflow: 'hidden' }]} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <Animated.View renderToHardwareTextureAndroid style={orb1Style}>
          <MeshOrb id="meshOrb1" color={palette[0]} opacity={orbOpacity} />
        </Animated.View>
        <Animated.View renderToHardwareTextureAndroid style={orb2Style}>
          <MeshOrb id="meshOrb2" color={palette[1]} opacity={orbOpacity * 0.92} />
        </Animated.View>
        <Animated.View renderToHardwareTextureAndroid style={orb3Style}>
          <MeshOrb id="meshOrb3" color={palette[2]} opacity={orbOpacity * 0.88} />
        </Animated.View>
      </Animated.View>

      <View renderToHardwareTextureAndroid style={veilStyle}>
        <Svg width={VEIL_TEX_W} height={VEIL_TEX_H} viewBox={`0 0 ${VEIL_TEX_W} ${VEIL_TEX_H}`}>
          <Defs>
            <LinearGradient id="fluidVeil" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme['c-000']} stopOpacity={theme.isDark ? 0.24 : 0.34} />
              <Stop offset="0.45" stopColor={theme['c-000']} stopOpacity={theme.isDark ? 0.12 : 0.22} />
              <Stop offset="0.82" stopColor={theme['c-000']} stopOpacity={theme.isDark ? 0.34 : 0.44} />
              <Stop offset="1" stopColor={theme['c-000']} stopOpacity={theme.isDark ? 0.62 : 0.68} />
            </LinearGradient>
          </Defs>
          <Rect width={VEIL_TEX_W} height={VEIL_TEX_H} fill="url(#fluidVeil)" />
        </Svg>
      </View>
    </View>
  )
})
