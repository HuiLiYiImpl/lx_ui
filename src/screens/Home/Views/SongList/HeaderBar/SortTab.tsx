import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity } from 'react-native'
import songlistState, { type SortInfo, type Source } from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'

export interface SortTabProps {
  onSortChange: (id: string) => void
}

export interface SortTabType {
  setSource: (source: Source, activeTab: SortInfo['id']) => void
}

export default forwardRef<SortTabType, SortTabProps>(({ onSortChange }, ref) => {
  const [sortList, setSortList] = useState<SortInfo[]>([])
  const [activeId, setActiveId] = useState<SortInfo['id']>('')
  const t = useI18n()
  const theme = useTheme()
  const scrollViewRef = useRef<ScrollView>(null)

  useImperativeHandle(ref, () => ({
    setSource(source, activeTab) {
      scrollViewRef.current?.scrollTo({ x: 0 })
      setSortList(songlistState.sortList[source]!)
      setActiveId(activeTab)
    },
  }))

  const sorts = useMemo(() => {
    return sortList.map(s => ({ label: t(`songlist_${s.tid}`), id: s.id }))
  }, [sortList, t])

  const handleSortChange = (id: string) => {
    onSortChange(id)
    setActiveId(id)
  }

  const activeColor = theme.isDark ? '#FFFFFF' : '#111218'
  const inactiveColor = theme.isDark ? 'rgba(255, 255, 255, 0.42)' : 'rgba(17, 18, 24, 0.36)'
  const activeHalo = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.60)'

  return (
    <ScrollView ref={scrollViewRef} style={styles.container} contentContainerStyle={styles.tabs} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" horizontal>
      {
        sorts.map(s => {
          const selected = activeId === s.id
          return (
            <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected }} activeOpacity={0.7}
              style={styles.button} onPress={() => { handleSortChange(s.id) }} key={s.id}>
              <Text size={14} style={[styles.buttonText, selected && [styles.buttonTextActive, { backgroundColor: activeHalo }]]}
                color={selected ? activeColor : inactiveColor}>{s.label}</Text>
            </TouchableOpacity>
          )
        })
      }
    </ScrollView>
  )
})

const styles = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
  },
  tabs: { paddingLeft: 14, paddingRight: 4, alignItems: 'center', gap: 4 },
  button: {
    minHeight: 40,
    justifyContent: 'center',
  },
  buttonText: {
    textAlign: 'center',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 16,
    overflow: 'hidden',
    fontWeight: '600',
  },
  buttonTextActive: {
    fontWeight: '800',
  },
})
