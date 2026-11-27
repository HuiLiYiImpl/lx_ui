import { StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import SearchTypeSelector from '../Views/Search/SearchTypeSelector'

export default function Header() {
  const activeId = useNavActiveId()
  const statusBarHeight = useStatusbarHeight()
  const t = useI18n()

  return (
    <View style={{ paddingTop: statusBarHeight }}>
      <View style={styles.header}>
        <Text accessibilityRole="header" size={23} style={styles.title} numberOfLines={1}>{t(activeId)}</Text>
        {activeId === 'nav_search' ? <SearchTypeSelector /> : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 16, gap: 10 },
  title: { flex: 1, fontWeight: '700', letterSpacing: -0.5 },
})
