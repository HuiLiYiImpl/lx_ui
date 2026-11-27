import { memo, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useBgPic } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { useWindowSize } from '@/utils/hooks'

const ORB_TEX = 64

const AuraOrb = memo(({ id, color, opacity }: { id: string, color: string, opacity: number }) => (
  <Svg width={ORB_TEX} height={ORB_TEX} viewBox="0 0 100 100">
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
        <Stop offset="48%" stopColor={color} stopOpacity={opacity * 0.52} />
        <Stop offset="100%" stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Rect width="100" height="100" fill={`url(#${id})`} />
  </Svg>
))

/**
 * 首页顶部柔和氛围光晕（参考 iOS 26 液态玻璃首页视觉）：
 * 使用 64dp GPU 纹理缩放的径向光球，浅色模式下呈现暖阳金橙 + 清新薄荷绿的空气感晕染，
 * 深色模式下化为克制的暮色琥珀 + 翡翠青紫微光，自然融进纯洁页面底色，零首帧位图负担。
 */
export default memo(() => {
  const theme = useTheme()
  const bgPic = useBgPic()
  const { width } = useWindowSize()
  const safeW = Math.max(width, 360)

  const orb1Size = safeW * 1.15
  const orb2Size = safeW * 0.96
  const orb3Size = safeW * 0.88

  const orb1Style = useMemo(() => ({
    position: 'absolute' as const,
    width: ORB_TEX,
    height: ORB_TEX,
    left: safeW * 0.64 - ORB_TEX / 2,
    top: -orb1Size * 0.14 - ORB_TEX / 2,
    transform: [{ scale: orb1Size / ORB_TEX }],
  }), [orb1Size, safeW])

  const orb2Style = useMemo(() => ({
    position: 'absolute' as const,
    width: ORB_TEX,
    height: ORB_TEX,
    left: safeW * 0.88 - ORB_TEX / 2,
    top: orb2Size * 0.34 - ORB_TEX / 2,
    transform: [{ scale: orb2Size / ORB_TEX }],
  }), [orb2Size, safeW])

  const orb3Style = useMemo(() => ({
    position: 'absolute' as const,
    width: ORB_TEX,
    height: ORB_TEX,
    left: safeW * 0.16 - ORB_TEX / 2,
    top: -orb3Size * 0.24 - ORB_TEX / 2,
    transform: [{ scale: orb3Size / ORB_TEX }],
  }), [orb3Size, safeW])

  const baseBg = bgPic
    ? 'transparent'
    : (theme.isDark ? '#0D0E15' : '#FFFFFF')

  const warmColor = theme.isDark ? '#D97706' : '#FF9E2C'
  const mintColor = theme.isDark ? '#10B981' : '#58E4A8'
  const softGlow = theme.isDark ? theme['c-primary'] : '#FFE27A'

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: baseBg, overflow: 'hidden' }]}>
      <View renderToHardwareTextureAndroid style={orb1Style}>
        <AuraOrb id="homeAuraWarm" color={warmColor} opacity={theme.isDark ? 0.28 : 0.72} />
      </View>
      <View renderToHardwareTextureAndroid style={orb2Style}>
        <AuraOrb id="homeAuraMint" color={mintColor} opacity={theme.isDark ? 0.24 : 0.56} />
      </View>
      <View renderToHardwareTextureAndroid style={orb3Style}>
        <AuraOrb id="homeAuraSoft" color={softGlow} opacity={theme.isDark ? 0.24 : 0.34} />
      </View>
    </View>
  )
})
