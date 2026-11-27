import { useEffect, useMemo, useState } from 'react'
import { StyleSheet } from 'react-native'

import { AnimatedSegmentedControl } from '@/components/common/Motion'
import { type SearchType } from '@/store/search/state'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { getSearchSetting } from '@/utils/data'

const SEARCH_TYPE_LIST = [
  'music',
  'songlist',
] as const

export default () => {
  const t = useI18n()
  const theme = useTheme()
  const [type, setType] = useState<SearchType>('music')

  useEffect(() => {
    void getSearchSetting().then(info => {
      setType(info.type)
    })
  }, [])

  const list = useMemo(() => {
    return SEARCH_TYPE_LIST.map(id => ({ label: t(`search_type_${id}`), id }))
  }, [t])

  const handleTypeChange = (next: SearchType) => {
    setType(next)
    global.app_event.searchTypeChanged(next)
  }

  return (
    <AnimatedSegmentedControl
      options={list}
      activeId={type}
      onChange={handleTypeChange}
      trackColor={theme.isDark ? 'rgba(34, 36, 48, 0.72)' : 'rgba(255, 255, 255, 0.62)'}
      pillColor={theme.isDark ? 'rgba(255, 255, 255, 0.16)' : '#FFFFFF'}
      activeTextColor={theme.isDark ? '#FFFFFF' : '#111218'}
      inactiveTextColor={theme.isDark ? 'rgba(255, 255, 255, 0.56)' : 'rgba(17, 18, 24, 0.50)'}
      fontSize={12.5}
      minHeight={30}
      style={styles.segmented}
    />
  )
}

const styles = StyleSheet.create({
  segmented: {
    width: 124,
  },
})
