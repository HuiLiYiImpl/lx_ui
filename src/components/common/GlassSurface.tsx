import { memo } from 'react'
import {
  Platform,
  requireNativeComponent,
  StyleSheet,
  UIManager,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '@/store/theme/hook'

interface NativeGlassBlurProps extends ViewProps {
  blurRadius?: number
  cornerRadius?: number
  tintColor?: string
  glassBorderColor?: string
  highlightColor?: string
  fallbackBaseColor?: string
  glowColor?: string
  glowIntensity?: number
  isDark?: boolean
  liveBlur?: boolean
}

const HAS_NATIVE_GLASS =
  Platform.OS === 'android' &&
  UIManager.getViewManagerConfig?.('LXGlassBlurView') != null

const NativeGlassBlur = HAS_NATIVE_GLASS
  ? requireNativeComponent<NativeGlassBlurProps>('LXGlassBlurView')
  : null

export type GlassVariant = 'dock' | 'pill' | 'circle' | 'card' | 'sheet' | 'menu' | 'drawer'

export interface GlassSurfaceProps extends ViewProps {
  variant?: GlassVariant
  borderRadius?: number
  blurRadius?: number
  liveBlur?: boolean
  tintColor?: string
  borderColor?: string
  highlightColor?: string
  glowColor?: string
  glowIntensity?: number
  style?: StyleProp<ViewStyle>
  children?: React.ReactNode
}

const getVariantPreset = (variant: GlassVariant, isDark: boolean) => {
  switch (variant) {
    case 'dock':
      return {
        tint: isDark ? 'rgba(24, 26, 36, 0.72)' : 'rgba(255, 255, 255, 0.74)',
        border: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(17, 18, 24, 0.08)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.98)',
        elevation: isDark ? 11 : 9,
        defaultRadius: 999,
        defaultBlur: 24,
        defaultGlowIntensity: 0.34,
      }
    case 'circle':
      return {
        tint: isDark ? 'rgba(28, 30, 42, 0.74)' : 'rgba(255, 255, 255, 0.78)',
        border: isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(17, 18, 24, 0.08)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.36)' : 'rgba(255, 255, 255, 0.98)',
        elevation: isDark ? 9 : 7,
        defaultRadius: 999,
        defaultBlur: 22,
        defaultGlowIntensity: 0.42,
      }
    case 'pill':
      return {
        tint: isDark ? 'rgba(34, 36, 50, 0.70)' : 'rgba(255, 255, 255, 0.74)',
        border: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(17, 18, 24, 0.08)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.96)',
        elevation: isDark ? 6 : 5,
        defaultRadius: 999,
        defaultBlur: 18,
        defaultGlowIntensity: 0.38,
      }
    case 'drawer':
      return {
        tint: isDark ? 'rgba(20, 22, 32, 0.78)' : 'rgba(255, 255, 255, 0.80)',
        border: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(17, 18, 24, 0.08)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.98)',
        elevation: isDark ? 12 : 9,
        defaultRadius: 28,
        defaultBlur: 28,
        defaultGlowIntensity: 0.24,
      }
    case 'sheet':
      return {
        tint: isDark ? 'rgba(22, 24, 34, 0.84)' : 'rgba(255, 255, 255, 0.86)',
        border: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 18, 24, 0.08)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.98)',
        elevation: isDark ? 12 : 9,
        defaultRadius: 24,
        defaultBlur: 26,
        defaultGlowIntensity: 0.22,
      }
    case 'menu':
      return {
        tint: isDark ? 'rgba(26, 28, 38, 0.84)' : 'rgba(255, 255, 255, 0.86)',
        border: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(17, 18, 24, 0.09)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.30)' : 'rgba(255, 255, 255, 0.96)',
        elevation: isDark ? 10 : 8,
        defaultRadius: 18,
        defaultBlur: 22,
        defaultGlowIntensity: 0.24,
      }
    case 'card':
    default:
      return {
        tint: isDark ? 'rgba(30, 32, 44, 0.68)' : 'rgba(255, 255, 255, 0.76)',
        border: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 18, 24, 0.07)',
        highlight: isDark ? 'rgba(255, 255, 255, 0.26)' : 'rgba(255, 255, 255, 0.94)',
        elevation: isDark ? 4 : 3,
        defaultRadius: 20,
        defaultBlur: 18,
        defaultGlowIntensity: 0.20,
      }
  }
}

/**
 * 统一液态磨砂玻璃表面组件（含光学柔和外光晕与顶部内漫射高光）：
 * Android 12+ 自动启用原生硬件实时模糊 + 色彩饱和度增强 + 彩色环境光晕；
 */
export const GlassSurface = memo(({
  variant = 'card',
  borderRadius,
  blurRadius,
  liveBlur = true,
  tintColor,
  borderColor,
  highlightColor,
  glowColor,
  glowIntensity,
  style,
  children,
  ...rest
}: GlassSurfaceProps) => {
  const theme = useTheme()
  const isDark = theme.isDark
  const preset = getVariantPreset(variant, isDark)
  const radius = borderRadius ?? preset.defaultRadius
  const blur = blurRadius ?? preset.defaultBlur
  const resolvedTint = tintColor ?? preset.tint
  const resolvedBorder = borderColor ?? preset.border
  const resolvedHighlight = highlightColor ?? preset.highlight
  const resolvedGlow = glowColor ?? theme['c-primary']
  const resolvedIntensity = glowIntensity ?? preset.defaultGlowIntensity
  const fallbackBase = isDark ? '#0D0E15' : '#FFFFFF'

  if (NativeGlassBlur) {
    return (
      <NativeGlassBlur
        blurRadius={blur}
        cornerRadius={radius}
        tintColor={resolvedTint}
        glassBorderColor={resolvedBorder}
        highlightColor={resolvedHighlight}
        fallbackBaseColor={fallbackBase}
        glowColor={resolvedGlow}
        glowIntensity={resolvedIntensity}
        isDark={isDark}
        liveBlur={liveBlur}
        style={[
          {
            elevation: preset.elevation,
            shadowColor: resolvedGlow,
            shadowOpacity: isDark ? 0.36 : 0.18,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 6 },
          },
          style,
        ]}
        {...rest}
      >
        {children}
      </NativeGlassBlur>
    )
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          borderRadius: radius,
          backgroundColor: resolvedTint,
          borderColor: resolvedBorder,
          borderTopColor: resolvedHighlight,
          elevation: preset.elevation,
          shadowColor: resolvedGlow,
          shadowOpacity: isDark ? 0.34 : 0.16,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  )
})

const styles = StyleSheet.create({
  fallback: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
})

export default GlassSurface
