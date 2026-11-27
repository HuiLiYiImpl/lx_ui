import { memo, useMemo } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'

const styles = createStyle({
  badge: {
    paddingHorizontal: 4.5,
    paddingVertical: 1,
    borderRadius: 4,
    marginRight: 5,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.1,
  },
})

export type BadgeType = 'normal' | 'secondary' | 'tertiary'

export default memo(({ type = 'normal', children }: {
  type?: BadgeType
  children: string
}) => {
  const theme = useTheme()
  const colors = useMemo(() => {
    const colors = { textColor: '', bgColor: theme['c-primary-alpha-900'] }
    switch (type) {
      case 'normal':
        colors.textColor = theme['c-badge-primary']
        break
      case 'secondary':
        colors.textColor = theme['c-badge-secondary']
        break
      case 'tertiary':
        colors.textColor = theme['c-badge-tertiary']
        break
    }
    return colors
  }, [type, theme])

  return (
    <View style={[styles.badge, { backgroundColor: colors.bgColor }]}>
      <Text style={styles.text} size={8.5} color={colors.textColor}>{children}</Text>
    </View>
  )
})

