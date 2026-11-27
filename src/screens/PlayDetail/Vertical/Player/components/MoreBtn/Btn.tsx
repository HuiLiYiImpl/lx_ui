import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { SpringPressable } from '@/components/common/Motion'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { scaleSizeW } from '@/utils/pixelRatio'

export const BTN_WIDTH = scaleSizeW(38)
export const BTN_ICON_SIZE = 20

export default ({ icon, color, onPress, onLongPress }: {
  icon: string
  color?: string
  onPress: () => void
  onLongPress?: () => void
}) => {
  const theme = useTheme()
  const tint = theme.isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.50)'

  return (
    <SpringPressable scaleTo={0.84} onPress={onPress} onLongPress={onLongPress}>
      <GlassSurface
        variant="circle"
        borderRadius={BTN_WIDTH / 2}
        liveBlur={false}
        tintColor={tint}
        glowColor={theme['c-primary']}
        glowIntensity={0.34}
        style={{ ...styles.cotrolBtn, width: BTN_WIDTH, height: BTN_WIDTH }}
      >
        <Icon name={icon} color={color ?? theme['c-550']} size={BTN_ICON_SIZE} />
      </GlassSurface>
    </SpringPressable>
  )
}

const styles = createStyle({
  cotrolBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
})
