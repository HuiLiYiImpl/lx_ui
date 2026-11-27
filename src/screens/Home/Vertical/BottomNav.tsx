import { memo, useEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { MOTION_EASE, SpringPressable, useReducedMotion } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { setNavActiveId } from '@/core/common'
import { useI18n } from '@/lang'
import { useNavActiveId } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { useKeyboard } from '@/utils/hooks'

const HEART_PATH = 'M12 20.45C11.73 20.45 11.46 20.36 11.24 20.19C8.21 17.85 3 13.48 3 8.88C3 5.79 5.42 3.5 8.32 3.5C9.99 3.5 11.48 4.32 12 5.42C12.52 4.32 14.01 3.5 15.68 3.5C18.58 3.5 21 5.79 21 8.88C21 13.48 15.79 17.85 12.76 20.19C12.54 20.36 12.27 20.45 12 20.45Z'

// 保留完整 4 项导出供侧边抽屉复用
export const HOME_TABS = [
  { id: 'nav_top', icon: 'leaderboard' },
  { id: 'nav_songlist', icon: 'album' },
  { id: 'nav_search', icon: 'search-2' },
  { id: 'nav_love', icon: 'love' },
] as const

// 底部悬浮液态玻璃胶囊内的主导航项；搜索项独立为右侧圆形玻璃球按钮
const DOCK_TABS = [
  { id: 'nav_top', icon: 'leaderboard' },
  { id: 'nav_songlist', icon: 'album' },
  { id: 'nav_love', icon: 'love' },
] as const

const PILL_PAD = 5

const TabItem = memo(({
  id,
  icon,
  label,
  selected,
  color,
}: {
  id: (typeof DOCK_TABS)[number]['id']
  icon: string
  label: string
  selected: boolean
  color: string
}) => {
  const iconScale = useRef(new Animated.Value(1)).current
  const mounted = useRef(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (selected) {
      iconScale.setValue(0.84)
      Animated.spring(iconScale, {
        toValue: 1,
        speed: 24,
        bounciness: 10,
        useNativeDriver: true,
      }).start()
    }
  }, [selected, iconScale])

  return (
    <SpringPressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      scaleTo={0.92}
      style={styles.tab}
      onPress={() => { setNavActiveId(id) }}
    >
      <Animated.View style={[styles.iconWrap, { transform: [{ scale: iconScale }] }]}>
        {id === 'nav_love'
          ? (
              <Svg key={selected ? 'love-filled' : 'love-outline'} width={21} height={21} viewBox="0 0 24 24">
                <Path
                  d={HEART_PATH}
                  fill={selected ? color : 'none'}
                  stroke={color}
                  strokeWidth={selected ? 1.4 : 1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            )
          : <Icon name={icon} rawSize={20} color={color} />}
      </Animated.View>
      <Text size={10} color={color} numberOfLines={1} style={selected ? styles.selected : styles.label}>{label}</Text>
    </SpringPressable>
  )
})

export default function BottomNav() {
  const activeId = useNavActiveId()
  const { keyboardShown } = useKeyboard()
  const reducedMotion = useReducedMotion()
  const theme = useTheme()
  const t = useI18n()

  const [pillWidth, setPillWidth] = useState(0)
  const indicatorX = useRef(new Animated.Value(0)).current
  const indicatorOpacity = useRef(new Animated.Value(1)).current
  const initialized = useRef(false)

  const dockIndex = DOCK_TABS.findIndex(tab => tab.id === activeId)
  const itemWidth = pillWidth > PILL_PAD * 2 ? (pillWidth - PILL_PAD * 2) / DOCK_TABS.length : 0

  useEffect(() => {
    if (itemWidth <= 0) return
    if (dockIndex < 0) {
      Animated.timing(indicatorOpacity, {
        toValue: 0,
        duration: 140,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }).start()
      return
    }
    const targetX = dockIndex * itemWidth
    if (!initialized.current) {
      initialized.current = true
      indicatorX.setValue(targetX)
      indicatorOpacity.setValue(1)
      return
    }
    Animated.parallel([
      Animated.timing(indicatorOpacity, {
        toValue: 1,
        duration: 140,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
      reducedMotion
        ? Animated.timing(indicatorX, {
          toValue: targetX,
          duration: 120,
          easing: MOTION_EASE.out,
          useNativeDriver: true,
        })
        : Animated.spring(indicatorX, {
          toValue: targetX,
          speed: 24,
          bounciness: 5,
          useNativeDriver: true,
        }),
    ]).start()
  }, [dockIndex, indicatorOpacity, indicatorX, itemWidth, reducedMotion])

  if (keyboardShown) return null

  const isSearchActive = activeId === 'nav_search'
  const inactiveInk = theme.isDark ? 'rgba(245, 245, 247, 0.78)' : '#1C1C22'
  const activeLensBg = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 18, 24, 0.07)'
  const activeLensBorder = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.65)'

  const handlePillLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    if (Math.abs(layout.width - pillWidth) > 0.5) {
      setPillWidth(layout.width)
    }
  }

  return (
    <View pointerEvents="box-none" style={styles.row}>
      <GlassSurface
        variant="dock"
        borderRadius={999}
        blurRadius={24}
        liveBlur
        onLayout={handlePillLayout}
        style={styles.navPill}
      >
        {itemWidth > 0
          ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.activeLens,
                  {
                    width: itemWidth,
                    backgroundColor: activeLensBg,
                    borderColor: activeLensBorder,
                    opacity: indicatorOpacity,
                    transform: [{ translateX: indicatorX }],
                  },
                ]}
              />
            )
          : null}
        {DOCK_TABS.map(({ id, icon }) => {
          const selected = id === activeId
          const color = selected ? theme['c-primary'] : inactiveInk
          return (
            <View key={id} style={styles.tabCell}>
              <TabItem id={id} icon={icon} label={t(id)} selected={selected} color={color} />
            </View>
          )
        })}
      </GlassSurface>

      <SpringPressable
        accessibilityRole="tab"
        accessibilityState={{ selected: isSearchActive }}
        accessibilityLabel={t('nav_search')}
        scaleTo={0.90}
        onPress={() => { setNavActiveId('nav_search') }}
      >
        <GlassSurface
          variant="circle"
          borderRadius={31}
          blurRadius={24}
          liveBlur
          glowColor={theme['c-primary']}
          glowIntensity={isSearchActive ? 0.72 : 0.40}
          tintColor={
            isSearchActive
              ? (theme.isDark ? 'rgba(91, 90, 247, 0.34)' : 'rgba(236, 236, 255, 0.86)')
              : undefined
          }
          style={styles.searchOrb}
        >
          <Icon name="search-2" rawSize={22} color={isSearchActive ? theme['c-primary'] : inactiveInk} />
        </GlassSurface>
      </SpringPressable>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navPill: {
    flex: 1,
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PILL_PAD,
  },
  activeLens: {
    position: 'absolute',
    left: PILL_PAD,
    top: PILL_PAD,
    bottom: PILL_PAD,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabCell: {
    flex: 1,
    zIndex: 1,
  },
  tab: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '500', letterSpacing: -0.1 },
  selected: { fontWeight: '700', letterSpacing: -0.1 },
  searchOrb: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
