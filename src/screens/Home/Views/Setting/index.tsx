import { useCallback, useRef, useState } from 'react'
import { Keyboard, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { setNavActiveId } from '@/core/common'
import { useI18n } from '@/lang'
import commonState from '@/store/common/state'
import { useTheme } from '@/store/theme/hook'
import { useHorizontalMode } from '@/utils/hooks'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import Main, { type SettingScreenIds } from './Main'

export type { SettingScreenIds } from './Main'

const categories = {
  basic: 'setting',
  player: 'play-outline',
  lyric_desktop: 'lyric-on',
  search: 'search-2',
  list: 'album',
  sync: 'list-loop',
  backup: 'sd-card',
  other: 'dots-vertical',
  version: 'available_updates',
  about: 'help',
} as const satisfies Record<SettingScreenIds, string>

const categoryIds = Object.keys(categories) as SettingScreenIds[]

export default function Setting() {
  const horizontal = useHorizontalMode()
  const [activeId, setActiveId] = useState(global.lx.settingActiveId)
  const categoryList = useRef<ScrollView>(null)
  const content = useRef<ScrollView>(null)
  const initialId = useRef(activeId)
  const theme = useTheme()
  const t = useI18n()

  useBackHandler(useCallback(() => {
    if (Object.keys(commonState.componentIds).length !== 1 || commonState.navActiveId !== 'nav_setting') return false
    setNavActiveId(commonState.lastNavActiveId)
    return true
  }, []))

  const changeCategory = (id: SettingScreenIds) => {
    if (id === activeId) return
    Keyboard.dismiss()
    content.current?.scrollTo({ y: 0, animated: false })
    global.lx.settingActiveId = id
    setActiveId(id)
  }

  const activePillTextColor = theme.isDark ? theme['c-000'] : '#FFFFFF'
  const separatorColor = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(60, 60, 67, 0.12)'

  return (
    <View style={[styles.screen, horizontal && styles.landscape]}>
      <ScrollView
        ref={categoryList}
        horizontal={!horizontal}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        style={[
          horizontal ? styles.rail : styles.chips,
          horizontal && { borderRightColor: separatorColor },
        ]}
        contentContainerStyle={[styles.categories, horizontal && styles.railContent]}
      >
        {categoryIds.map(id => {
          const selected = id === activeId
          const color = selected
            ? (horizontal ? theme['c-primary-dark-100'] : activePillTextColor)
            : theme['c-600']
          const iconColor = selected
            ? (horizontal ? theme['c-primary'] : activePillTextColor)
            : theme['c-550']
          const bgColor = horizontal
            ? (selected ? theme['c-primary-alpha-900'] : 'transparent')
            : (selected ? theme['c-primary'] : (theme.isDark ? 'rgba(34, 36, 48, 0.72)' : 'rgba(255, 255, 255, 0.72)'))
          return (
            <TouchableOpacity
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              activeOpacity={0.75}
              hitSlop={horizontal ? undefined : { top: 6, bottom: 6, left: 2, right: 2 }}
              onLayout={id === initialId.current
                ? ({ nativeEvent: { layout } }) => {
                    if (horizontal) categoryList.current?.scrollTo({ y: Math.max(0, layout.y - 8), animated: false })
                    else categoryList.current?.scrollTo({ x: Math.max(0, layout.x - 16), animated: false })
                  }
                : undefined}
              onPress={() => { changeCategory(id) }}
            >
              {horizontal
                ? (
                    <View style={[styles.railCategory, { backgroundColor: bgColor }]}>
                      <Icon name={categories[id]} rawSize={15} color={iconColor} />
                      <Text size={13} color={color} style={selected ? styles.selected : styles.label}>{t(`setting_${id}`)}</Text>
                    </View>
                  )
                : (
                    <GlassSurface
                      variant="pill"
                      borderRadius={18}
                      liveBlur={false}
                      tintColor={bgColor}
                      borderColor={selected ? 'rgba(255, 255, 255, 0.25)' : undefined}
                      highlightColor={selected ? 'rgba(255, 255, 255, 0.60)' : undefined}
                      glowColor={theme['c-primary']}
                      glowIntensity={selected ? 0.72 : 0.34}
                      style={styles.category}
                    >
                      <Icon name={categories[id]} rawSize={15} color={iconColor} />
                      <Text size={13} color={color} style={selected ? styles.selected : styles.label}>{t(`setting_${id}`)}</Text>
                    </GlassSurface>
                  )}
            </TouchableOpacity>
          )
        })}
      </ScrollView>
      <ScrollView
        ref={content}
        keyboardShouldPersistTaps="always"
        style={styles.options}
        contentContainerStyle={styles.cards}
      >
        <Main id={activeId} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  landscape: { flexDirection: 'row' },
  chips: { flexGrow: 0, flexShrink: 0 },
  rail: { width: '25%', minWidth: 128, maxWidth: 260, flexGrow: 0, borderRightWidth: StyleSheet.hairlineWidth },
  categories: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  railContent: { paddingHorizontal: 10, paddingVertical: 10, gap: 4 },
  category: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 6,
  },
  railCategory: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  label: { fontWeight: '500' },
  selected: { fontWeight: '600' },
  options: { flex: 1 },
  cards: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 },
})
