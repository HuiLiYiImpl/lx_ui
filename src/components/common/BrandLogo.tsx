import { memo, useId } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'

interface BrandLogoProps {
  size?: number
  variant?: 'badge' | 'glyph'
  color?: string
  style?: ViewStyle
}

// Unified LX Music ("洛雪音乐") vector paths on 100x100 viewBox:
// Sculptural beamed double eighth note with soft rounded inner joins + 4-point snow-spark.
const NOTE_BEAM_PATH = 'M 39.2 69.0 L 39.2 35.0 C 39.2 31.1 41.6 28.4 45.4 27.5 L 69.2 22.2 C 72.6 21.4 75.2 23.8 75.2 27.2 L 75.2 62.0 L 68.5 62.0 L 68.5 39.0 C 68.5 37.3 67.1 36.2 65.5 36.6 L 48.8 40.3 C 47.1 40.7 45.9 42.1 45.9 43.8 L 45.9 69.0 Z'
const SNOW_SPARK_PATH = 'M 25.8 25.8 C 26.6 31.1 28.5 33.0 33.8 33.8 C 28.5 34.6 26.6 36.5 25.8 41.8 C 25.0 36.5 23.1 34.6 17.8 33.8 C 23.1 33.0 25.0 31.1 25.8 25.8 Z'

export default memo(({ size = 40, variant = 'badge', color = '#FFFFFF', style }: BrandLogoProps) => {
  const uid = useId().replace(/:/g, '')

  if (variant === 'glyph') {
    return (
      <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <G transform="translate(50 50) scale(1.06) translate(-50 -50)">
            <Path d={NOTE_BEAM_PATH} fill={color} />
            <Ellipse cx={35.8} cy={70.2} rx={10.2} ry={8.2} rotation={-18} origin="35.8, 70.2" fill={color} />
            <Ellipse cx={65.1} cy={63.4} rx={10.2} ry={8.2} rotation={-18} origin="65.1, 63.4" fill={color} />
            <Path d={SNOW_SPARK_PATH} fill={color} opacity={0.9} />
          </G>
        </Svg>
      </View>
    )
  }

  const radius = size * 0.225
  const bgId = `bg_${uid}`
  const topGlowId = `tg_${uid}`
  const bottomGlowId = `bg2_${uid}`
  const glyphGradId = `gg_${uid}`
  const clipId = `cp_${uid}`

  return (
    <View style={[styles.badgeShadow, { width: size, height: size, borderRadius: radius }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={bgId} x1="0.12" y1="0" x2="0.88" y2="1">
            <Stop offset="0" stopColor="#827EFF" />
            <Stop offset="0.48" stopColor="#5B5AF7" />
            <Stop offset="1" stopColor="#3B30CA" />
          </LinearGradient>
          <RadialGradient id={topGlowId} cx="32%" cy="12%" r="70%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
            <Stop offset="0.55" stopColor="#B0ACFF" stopOpacity="0.08" />
            <Stop offset="1" stopColor="#5B5AF7" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={bottomGlowId} cx="80%" cy="94%" r="65%">
            <Stop offset="0" stopColor="#B284FF" stopOpacity="0.34" />
            <Stop offset="1" stopColor="#3B30CA" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={glyphGradId} x1="0.3" y1="0" x2="0.7" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.7" stopColor="#F5F5FF" />
            <Stop offset="1" stopColor="#E4E3FF" />
          </LinearGradient>
          <ClipPath id={clipId}>
            <Rect x={0} y={0} width={100} height={100} rx={22.5} ry={22.5} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>
          <Rect x={0} y={0} width={100} height={100} fill={`url(#${bgId})`} />
          <Rect x={0} y={0} width={100} height={100} fill={`url(#${topGlowId})`} />
          <Rect x={0} y={0} width={100} height={100} fill={`url(#${bottomGlowId})`} />
          <G transform="translate(50 50) scale(0.95) translate(-50 -50)">
            <Path d={NOTE_BEAM_PATH} fill={`url(#${glyphGradId})`} />
            <Ellipse cx={35.8} cy={70.2} rx={10.2} ry={8.2} rotation={-18} origin="35.8, 70.2" fill={`url(#${glyphGradId})`} />
            <Ellipse cx={65.1} cy={63.4} rx={10.2} ry={8.2} rotation={-18} origin="65.1, 63.4" fill={`url(#${glyphGradId})`} />
            <Path d={SNOW_SPARK_PATH} fill="#FFFFFF" opacity={0.94} />
          </G>
          <Rect x={0.7} y={0.7} width={98.6} height={98.6} rx={21.8} ry={21.8} fill="none" stroke="rgba(255, 255, 255, 0.22)" strokeWidth={1.4} />
        </G>
      </Svg>
    </View>
  )
})

const styles = StyleSheet.create({
  badgeShadow: {
    shadowColor: '#4A45E6',
    shadowOpacity: 0.24,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
})
