import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { SpringPressable } from '@/components/common/Motion'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

export default ({ icon, color, onPress }: {
  icon: string
  color?: string
  onPress: () => void
}) => {
  const theme = useTheme()

  return (
    <SpringPressable scaleTo={0.86} onPress={onPress} style={styles.button}>
      <GlassSurface variant="circle" borderRadius={19} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.42} style={styles.circle}>
        <Icon name={icon} color={color} size={17} />
      </GlassSurface>
    </SpringPressable>
  )
}

const styles = createStyle({
  button: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
