import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { TouchableOpacity } from 'react-native'

import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { useActiveListId, useListFetching } from '@/store/list/hook'
import listState from '@/store/list/state'
import { createStyle } from '@/utils/tools'
import { getListPrevSelectId } from '@/utils/data'
import { setActiveList } from '@/core/list'
import Text from '@/components/common/Text'
import { LIST_IDS } from '@/config/constant'
import Loading from '@/components/common/Loading'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'

export interface ActiveListProps {
  onShowSearchBar: () => void
  onScrollToTop: () => void
}
export interface ActiveListType {
  setVisibleBar: (visible: boolean) => void
}

export default forwardRef<ActiveListType, ActiveListProps>(({ onShowSearchBar, onScrollToTop }, ref) => {
  const theme = useTheme()
  const t = useI18n()
  const currentListId = useActiveListId()
  const fetching = useListFetching(currentListId)
  const langId = useSettingValue('common.langId')
  const currentListName = useMemo(() => {
    switch (currentListId) {
      case LIST_IDS.TEMP:
        return global.i18n.t('list_name_temp')
      case LIST_IDS.DEFAULT:
        return global.i18n.t('list_name_default')
      case LIST_IDS.LOVE:
        return global.i18n.t('list_name_love')
      default:
        return listState.allList.find(l => l.id === currentListId)?.name ?? ''
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentListId, langId])
  const [visibleBar, setVisibleBar] = useState(true)

  useImperativeHandle(ref, () => ({
    setVisibleBar(visible) {
      setVisibleBar(visible)
    },
  }))

  const showList = () => {
    global.app_event.changeLoveListVisible(true)
  }

  useEffect(() => {
    void getListPrevSelectId().then((id) => {
      setActiveList(id)
    })
  }, [])

  return (
    <GlassSurface
      variant="pill"
      borderRadius={18}
      liveBlur={false}
      glowColor={theme['c-primary']}
      glowIntensity={0.36}
      pointerEvents={visibleBar ? 'auto' : 'none'}
      importantForAccessibility={visibleBar ? 'auto' : 'no-hide-descendants'}
      style={[styles.currentList, { opacity: visibleBar ? 1 : 0 }]}
    >
      <TouchableOpacity accessibilityRole="button" activeOpacity={0.65} onPress={showList} onLongPress={onScrollToTop} style={styles.listButton}>
        <Icon color={theme['c-primary']} name="album" rawSize={18} />
        {fetching ? <Loading color={theme['c-primary']} /> : null}
        <Text size={15} style={styles.currentListText} numberOfLines={1}>{currentListName}</Text>
        <Icon color={theme['c-400']} name="chevron-right" rawSize={12} />
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" activeOpacity={0.65} accessibilityLabel={t('nav_search')} style={styles.currentListBtns} onPress={onShowSearchBar}>
        <Icon color={theme['c-primary-dark-100']} name="search-2" rawSize={17} />
      </TouchableOpacity>
    </GlassSurface>
  )
})

const styles = createStyle({
  currentList: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    minHeight: 46,
    alignItems: 'center',
  },
  listButton: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 46,
    alignItems: 'center',
    paddingLeft: 14,
    gap: 8,
  },
  currentListText: {
    flex: 1,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  currentListBtns: {
    width: 46,
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
})
