import { useCallback, useEffect, useImperativeHandle, forwardRef, useMemo, useRef, useState, type Ref } from 'react'
import { View, Animated, StyleSheet, TouchableHighlight, TouchableWithoutFeedback } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useWindowSize } from '@/utils/hooks'

import Modal, { type ModalType } from './Modal'
import { GlassSurface } from './GlassSurface'
import { MOTION_DUR, MOTION_EASE, useReducedMotion } from './Motion'

import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'
import { scaleSizeH, scaleSizeW } from '@/utils/pixelRatio'

const menuItemHeight = scaleSizeH(42)
const menuItemWidth = scaleSizeW(120)

export interface Position { w: number, h: number, x: number, y: number, menuWidth?: number, menuHeight?: number }
export interface MenuSize { width?: number, height?: number }
export type Menus = Readonly<Array<{ action: string, label: string, disabled?: boolean }>>

const styles = createStyle({
  menu: {
    position: 'absolute',
  },
  glassMenu: {
    flex: 1,
    paddingVertical: 5,
    paddingHorizontal: 5,
  },
  menuItem: {
    paddingLeft: 12,
    paddingRight: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  menuLabel: {
    flex: 1,
    fontWeight: '500',
  },
  activeText: {
    flex: 1,
    fontWeight: '600',
  },
})

const StaggerMenuRow = ({
  index,
  reducedMotion,
  children,
}: {
  index: number
  reducedMotion: boolean
  children: React.ReactNode
}) => {
  const anim = useRef(new Animated.Value(reducedMotion || index >= 7 ? 1 : 0)).current

  useEffect(() => {
    if (reducedMotion || index >= 7) return
    Animated.sequence([
      Animated.delay(index * 24),
      Animated.timing(anim, {
        toValue: 1,
        duration: 150,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
    ]).start()
  }, [anim, index, reducedMotion])

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, 0],
  })

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  )
}

interface Props<M extends Menus = Menus> {
  menus: Readonly<M>
  onPress?: (menu: M[number]) => void
  buttonPosition: Position
  menuSize: MenuSize
  onHide: () => void
  width?: number
  height?: number
  fontSize?: number
  center?: boolean
  activeId?: M[number]['action'] | null
}

const Menu = ({
  buttonPosition,
  menuSize,
  menus,
  width,
  height,
  onPress = () => {},
  onHide,
  activeId,
  fontSize = 14,
  center = false,
}: Props) => {
  const theme = useTheme()
  const reducedMotion = useReducedMotion()
  const windowSize = useWindowSize()
  const animScale = useRef(new Animated.Value(reducedMotion ? 1 : 0.88)).current
  const animOpacity = useRef(new Animated.Value(0)).current
  const animTranslateY = useRef(new Animated.Value(0)).current
  const isClosing = useRef(false)

  const menuItemStyle = useMemo(() => {
    return {
      width: Math.max(width ?? menuSize.width ?? menuItemWidth, 108),
      height: height ?? menuSize.height ?? menuItemHeight,
    }
  }, [menuSize, width, height])

  const { frameStyle, showInBottom } = useMemo(() => {
    let menuHeight = menus.length * menuItemStyle.height + 12
    const topHeight = buttonPosition.y - 24
    const bottomHeight = windowSize.height - buttonPosition.y - buttonPosition.h - 24
    if (menuHeight > topHeight && menuHeight > bottomHeight) menuHeight = Math.max(topHeight, bottomHeight)

    const menuWidth = menuItemStyle.width + 10
    const bottomSpace = windowSize.height - buttonPosition.y - buttonPosition.h - 24
    const rightSpace = windowSize.width - buttonPosition.x - menuWidth
    const inBottom = bottomSpace >= menuHeight
    const showInRight = rightSpace >= 8
    const frame: {
      height: number
      width: number
      top: number
      left?: number
      right?: number
    } = {
      height: menuHeight,
      top: inBottom ? buttonPosition.y + buttonPosition.h + 4 : buttonPosition.y - menuHeight - 4,
      width: menuWidth,
    }
    if (showInRight) {
      frame.left = Math.max(8, buttonPosition.x)
    } else {
      frame.right = Math.max(8, windowSize.width - buttonPosition.x - buttonPosition.w)
    }
    return { frameStyle: frame, showInBottom: inBottom }
  }, [menus.length, menuItemStyle, buttonPosition, windowSize])

  // 锚定按钮方向弹性展开（含错落选项入场）
  useEffect(() => {
    isClosing.current = false
    animTranslateY.setValue(reducedMotion ? 0 : (showInBottom ? -8 : 8))
    animScale.setValue(reducedMotion ? 1 : 0.88)
    animOpacity.setValue(0)
    Animated.parallel([
      Animated.timing(animScale, {
        toValue: 1,
        duration: reducedMotion ? 100 : MOTION_DUR.small,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
      Animated.timing(animTranslateY, {
        toValue: 0,
        duration: reducedMotion ? 100 : MOTION_DUR.small,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
      Animated.timing(animOpacity, {
        toValue: 1,
        duration: reducedMotion ? 100 : 140,
        easing: MOTION_EASE.out,
        useNativeDriver: true,
      }),
    ]).start()
  }, [animOpacity, animScale, animTranslateY, reducedMotion, showInBottom])

  const closeWithAnimation = useCallback((callback?: () => void) => {
    if (isClosing.current) return
    isClosing.current = true
    const dur = reducedMotion ? 80 : 135
    Animated.parallel([
      Animated.timing(animScale, {
        toValue: reducedMotion ? 1 : 0.92,
        duration: dur,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
      Animated.timing(animTranslateY, {
        toValue: reducedMotion ? 0 : (showInBottom ? -6 : 6),
        duration: dur,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
      Animated.timing(animOpacity, {
        toValue: 0,
        duration: dur,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosing.current = false
      callback?.()
      onHide()
    })
  }, [animOpacity, animScale, animTranslateY, onHide, reducedMotion, showInBottom])

  const menuPress = (menu: Menus[number]) => {
    closeWithAnimation(() => { onPress(menu) })
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <TouchableWithoutFeedback onPress={() => { closeWithAnimation() }}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>
      <Animated.View
        style={[
          styles.menu,
          frameStyle,
          {
            opacity: animOpacity,
            transform: [{ translateY: animTranslateY }, { scale: animScale }],
          },
        ]}
        onStartShouldSetResponder={() => true}
      >
        <GlassSurface variant="menu" borderRadius={18} blurRadius={22} liveBlur style={styles.glassMenu}>
          <Animated.ScrollView keyboardShouldPersistTaps={'always'} showsVerticalScrollIndicator={false}>
            {
              menus.map((menu, index) => (
                <StaggerMenuRow key={menu.action} index={index} reducedMotion={reducedMotion}>
                  {menu.disabled
                    ? (
                        <View
                          style={[styles.menuItem, { height: menuItemStyle.height, opacity: 0.4 }]}
                        >
                          <Text style={[styles.menuLabel, { textAlign: center ? 'center' : 'left' }]} size={fontSize} numberOfLines={1}>{menu.label}</Text>
                        </View>
                      )
                    : menu.action == activeId
                      ? (
                          <View
                            style={[styles.menuItem, { height: menuItemStyle.height, backgroundColor: theme['c-primary-alpha-900'] }]}
                          >
                            <Text style={[styles.activeText, { textAlign: center ? 'center' : 'left' }]} color={theme['c-primary']} size={fontSize} numberOfLines={1}>{menu.label}</Text>
                            <Svg width={14} height={14} viewBox="0 0 24 24">
                              <Path d="M20 6L9 17L4 12" fill="none" stroke={theme['c-primary']} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                            </Svg>
                          </View>
                        )
                      : (
                          <TouchableHighlight
                            style={[styles.menuItem, { height: menuItemStyle.height }]}
                            underlayColor={theme['c-primary-alpha-900']}
                            onPress={() => { menuPress(menu) }}
                          >
                            <Text style={[styles.menuLabel, { textAlign: center ? 'center' : 'left' }]} size={fontSize} numberOfLines={1}>{menu.label}</Text>
                          </TouchableHighlight>
                        )}
                </StaggerMenuRow>
              ))
            }
          </Animated.ScrollView>
        </GlassSurface>
      </Animated.View>
    </View>
  )
}

export interface MenuProps<M extends Menus = Menus> {
  menus: M
  onPress: (menu: M[number]) => void
  onHide?: () => void
  width?: number
  height?: number
  fontSize?: number
  center?: boolean
  activeId?: M[number]['action'] | null
}

export interface MenuType {
  show: (position: Position, menuSize?: MenuSize) => void
  hide: () => void
}

const Component = <M extends Menus>({ menus, width, height, activeId, onHide, onPress, fontSize, center }: MenuProps<M>, ref: Ref<MenuType>) => {
  const modalRef = useRef<ModalType>(null)
  const [position, setPosition] = useState<Position>({ w: 0, h: 0, x: 0, y: 0 })
  const [menuSize, setMenuSize] = useState<MenuSize>({ })
  const hide = useCallback(() => {
    modalRef.current?.setVisible(false)
  }, [])
  useImperativeHandle(ref, () => ({
    show(newPosition, menuSize) {
      setPosition(newPosition)
      if (menuSize) setMenuSize(menuSize)
      modalRef.current?.setVisible(true)
    },
    hide() {
      hide()
    },
  }), [hide])

  return (
    <Modal animationType="none" bgHide={false} onHide={onHide} ref={modalRef}>
      <Menu menus={menus} width={width} height={height} activeId={activeId} buttonPosition={position} menuSize={menuSize} onPress={onPress} onHide={hide} fontSize={fontSize} center={center} />
    </Modal>
  )
}

export default forwardRef(Component) as <M extends Menus>(p: MenuProps<M> & { ref?: Ref<MenuType> }) => JSX.Element | null
