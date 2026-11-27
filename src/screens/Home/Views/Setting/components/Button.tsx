import { memo } from 'react'

import { GlassSurface } from '@/components/common/GlassSurface'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import { type BtnProps } from '@/components/common/Button'

type ButtonProps = BtnProps

export default memo(({ disabled, onPress, children }: ButtonProps) => {
  const theme = useTheme()

  return (
    <SpringPressable
      accessibilityRole="button"
      scaleTo={0.95}
      disabled={disabled}
      onPress={onPress}
      style={[styles.wrap, disabled && styles.disabled]}
    >
      <GlassSurface
        variant="pill"
        borderRadius={13}
        liveBlur={false}
        tintColor={theme.isDark ? 'rgba(91, 90, 247, 0.22)' : 'rgba(238, 239, 255, 0.85)'}
        glowColor={theme['c-primary']}
        glowIntensity={0.50}
        style={styles.button}
      >
        <Text size={13.5} style={styles.text} color={theme['c-primary-dark-100']}>{children}</Text>
      </GlassSurface>
    </SpringPressable>
  )
})

const styles = createStyle({
  wrap: {
    marginRight: 10,
  },
  disabled: {
    opacity: 0.4,
  },
  button: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 7,
  },
  text: {
    fontWeight: '600',
  },
})
