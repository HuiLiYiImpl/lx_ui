import { useRef, useState, useCallback, useMemo, forwardRef, useImperativeHandle, type Ref } from 'react'
import { StyleSheet, View, Animated } from 'react-native'
import { GlassSurface } from '@/components/common/GlassSurface'
import { MOTION_DUR, MOTION_EASE } from '@/components/common/Motion'
import { useTheme } from '@/store/theme/hook'
import List, { type ItemT, type ListProps, type ListType } from './List'

export interface SearchTipListProps<T> extends ListProps<T> {
  onPressBg?: () => void
}
export interface SearchTipListType<T> {
  setList: (list: T[]) => void
  setHeight: (height: number) => void
}

const noop = () => {}

const Component = <T extends ItemT<T>>({ onPressBg = noop, ...props }: SearchTipListProps<T>, ref: Ref<SearchTipListType<T>>) => {
  const theme = useTheme()
  const translateY = useRef(new Animated.Value(-8)).current
  const opacity = useRef(new Animated.Value(0)).current
  const [visible, setVisible] = useState(false)
  const [animatePlayed, setAnimatPlayed] = useState(true)
  const listRef = useRef<ListType<T>>(null)
  const prevListRef = useRef<T[]>([])
  const heightRef = useRef(0)

  const handleShow = useCallback(() => {
    if (!heightRef.current) return
    setVisible(true)
    setAnimatPlayed(false)
    requestAnimationFrame(() => {
      translateY.setValue(-10)
      opacity.setValue(0)

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: MOTION_DUR.small,
          easing: MOTION_EASE.out,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: MOTION_DUR.small,
          easing: MOTION_EASE.out,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setAnimatPlayed(true)
      })
    })
  }, [opacity, translateY])

  const handleHide = useCallback(() => {
    setAnimatPlayed(false)
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -8,
        duration: MOTION_DUR.exitFast,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: MOTION_DUR.exitFast,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
    ]).start((finished) => {
      if (!finished) return
      setVisible(false)
      setAnimatPlayed(true)
    })
  }, [opacity, translateY])

  useImperativeHandle(ref, () => ({
    setList(list) {
      if (prevListRef.current.length) {
        if (!list.length) handleHide()
      } else if (list.length) handleShow()
      prevListRef.current = list
      requestAnimationFrame(() => {
        listRef.current?.setList(list)
      })
    },
    setHeight(height) {
      heightRef.current = height
    },
  }))

  const component = useMemo(() => (
    <Animated.View
      style={[
        styles.anima,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={styles.container}>
        <GlassSurface
          variant="menu"
          borderRadius={20}
          blurRadius={24}
          liveBlur
          glowColor={theme['c-primary']}
          glowIntensity={0.34}
          style={styles.glassCard}
        >
          <List ref={listRef} {...props} />
        </GlassSurface>
      </View>
      <View style={styles.blank} onTouchStart={onPressBg} />
    </Animated.View>
  ), [onPressBg, opacity, props, theme, translateY])

  return !visible && animatePlayed ? null : component
}

export default forwardRef(Component) as
  <T,>(p: SearchTipListProps<T> & { ref?: Ref<SearchTipListType<T>> }) => JSX.Element | null

const styles = StyleSheet.create({
  anima: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: '100%',
    width: '100%',
    zIndex: 10,
  },
  container: {
    flex: 0,
    paddingHorizontal: 16,
    paddingTop: 2,
    maxHeight: '76%',
  },
  glassCard: {
    paddingVertical: 6,
  },
  blank: {
    flex: 1,
    flexGrow: 1,
  },
})
