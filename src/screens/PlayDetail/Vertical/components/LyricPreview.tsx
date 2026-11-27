import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, FlatList, TouchableOpacity, View, type LayoutChangeEvent, type ListRenderItem } from 'react-native'
import { type Line, useLrcPlay, useLrcSet } from '@/plugins/lyric'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { setSpText } from '@/utils/pixelRatio'
import { MOTION_EASE, useReducedMotion } from '@/components/common/Motion'
import Text from '@/components/common/Text'

const LINE_PADDING = 8

interface RowProps {
  line: Line
  distance: number
  size: number
  align: 'left' | 'center' | 'right'
  isDark: boolean
  activeColor: string
  inactiveColor: string
  translationColor: string
  reducedMotion: boolean
  onPress: (time: number) => void
}

const Row = memo(({
  line,
  distance,
  size,
  align,
  isDark,
  activeColor,
  inactiveColor,
  translationColor,
  reducedMotion,
  onPress,
}: RowProps) => {
  const active = distance === 0
  const targetOpacity = active ? 1 : distance === 1 ? 0.5 : 0.24
  const animFocus = useRef(new Animated.Value(active ? 1 : 0)).current
  const prevActive = useRef(active)

  useEffect(() => {
    if (prevActive.current === active) return
    prevActive.current = active
    Animated.timing(animFocus, {
      toValue: active ? 1 : 0,
      duration: reducedMotion ? 100 : 220,
      easing: MOTION_EASE.out,
      useNativeDriver: true,
    }).start()
  }, [active, animFocus, reducedMotion])

  const rowScale = animFocus.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1.02],
  })

  return (
    <TouchableOpacity activeOpacity={0.7} onPress={() => { onPress(line.time) }} style={styles.rowWrap}>
      <Animated.View
        style={[
          styles.row,
          active && { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(91, 90, 247, 0.07)' },
          { transform: [{ scale: reducedMotion ? 1 : rowScale }] },
        ]}
      >
        <Text
          textBreakStrategy="simple"
          numberOfLines={3}
          size={size}
          color={active ? activeColor : inactiveColor}
          style={{
            ...styles.lineText,
            fontWeight: active ? '700' : distance === 1 ? '600' : '500',
            textAlign: align,
            opacity: targetOpacity,
            lineHeight: setSpText(size) * 1.35,
          }}
        >{line.text}</Text>
        {line.extendedLyrics.map((text, index) => (
          <Text
            key={index}
            textBreakStrategy="simple"
            numberOfLines={2}
            size={size * 0.78}
            color={translationColor}
            style={{ ...styles.translation, textAlign: align, opacity: targetOpacity * 0.9, lineHeight: setSpText(size * 0.78) * 1.3 }}
          >{text}</Text>
        ))}
      </Animated.View>
    </TouchableOpacity>
  )
})

export default memo(() => {
  const theme = useTheme()
  const reducedMotion = useReducedMotion()
  const t = useI18n()
  const lines = useLrcSet()
  const { line: activeLine } = useLrcPlay()
  const lrcFontSize = useSettingValue('playDetail.vertical.style.lrcFontSize')
  const align = useSettingValue('playDetail.style.align')
  const listRef = useRef<FlatList<Line>>(null)
  const [viewHeight, setViewHeight] = useState(0)
  const hasInitialScrolled = useRef(false)

  const size = Math.max(lrcFontSize / 10 * 0.85, 12)
  const isDark = theme.isDark
  const activeColor = theme['c-primary-dark-100']
  const inactiveColor = theme['c-500']
  const translationColor = theme['c-450']

  const handleLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    setViewHeight(prev => (Math.abs(prev - nativeEvent.layout.height) > 1 ? nativeEvent.layout.height : prev))
  }, [])

  const handlePress = useCallback((time: number) => {
    global.app_event.setProgress(time)
  }, [])

  useEffect(() => {
    if (viewHeight <= 0 || activeLine < 0 || !listRef.current || !lines.length) return
    const animated = hasInitialScrolled.current
    hasInitialScrolled.current = true
    try {
      listRef.current.scrollToIndex({
        index: Math.min(activeLine, lines.length - 1),
        animated,
        viewPosition: 0.5,
      })
    } catch {}
  }, [activeLine, lines.length, viewHeight])

  const renderItem = useCallback<ListRenderItem<Line>>(({ item, index }) => (
    <Row
      line={item}
      distance={Math.abs(index - activeLine)}
      size={size}
      align={align}
      isDark={isDark}
      activeColor={activeColor}
      inactiveColor={inactiveColor}
      translationColor={translationColor}
      reducedMotion={reducedMotion}
      onPress={handlePress}
    />
  ), [activeColor, activeLine, align, handlePress, inactiveColor, isDark, reducedMotion, size, translationColor])

  const paddingVertical = useMemo(() => Math.max(viewHeight / 2 - 22, 0), [viewHeight])

  if (!lines.length) {
    return (
      <View style={styles.empty} onLayout={handleLayout}>
        <Text size={13} color={theme['c-400']}>{t('play_detail_no_lyric')}</Text>
      </View>
    )
  }

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <FlatList
        ref={listRef}
        data={lines}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${index}${item.text}`}
        initialNumToRender={7}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews
        showsVerticalScrollIndicator={false}
        fadingEdgeLength={60}
        contentContainerStyle={{ paddingTop: paddingVertical, paddingBottom: paddingVertical }}
        onScrollToIndexFailed={(info) => {
          requestAnimationFrame(() => {
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false })
          })
        }}
      />
    </View>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  rowWrap: {
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  row: {
    paddingTop: LINE_PADDING,
    paddingBottom: LINE_PADDING,
    paddingLeft: 12,
    paddingRight: 12,
    borderRadius: 12,
  },
  lineText: {
    // opacity 由行距控制
  },
  translation: {
    paddingTop: 3,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
