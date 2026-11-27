import { StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'

export default function Section({ title, children }: { title: string, children: React.ReactNode }) {
  const theme = useTheme()
  const titleColor = theme.isDark ? '#F5F5F7' : '#111218'

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" size={18} color={titleColor} style={styles.title}>{title}</Text>
      <View style={styles.body}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 18,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.4,
    paddingHorizontal: 2,
    paddingBottom: 10,
  },
  body: {
    paddingHorizontal: 2,
  },
})
