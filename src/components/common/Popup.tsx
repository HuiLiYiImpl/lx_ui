import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react'
import { Animated, PanResponder, StyleSheet, TouchableWithoutFeedback, View, TouchableOpacity } from 'react-native'

import Modal, { type ModalType } from './Modal'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { MOTION_DUR, MOTION_EASE, useReducedMotion } from '@/components/common/Motion'
import { useKeyboard } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'
import { useStatusbarHeight } from '@/store/common/hook'

const styles = createStyle({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.34)',
  },
  centeredView: {
    flex: 1,
  },
  modalView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  glassSheet: {
    width: '100%',
    flexShrink: 1,
  },
  glassSheetSide: {
    width: '100%',
    flex: 1,
  },
  grabberWrap: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 2,
  },
  grabber: {
    width: 36,
    height: 4.5,
    borderRadius: 2.5,
  },
  header: {
    flex: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    flex: 1,
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingRight: 10,
  },
  closeBtn: {
    flexGrow: 0,
    flexShrink: 0,
    height: 28,
    width: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
})

export interface PopupProps {
  onHide?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  position?: 'top' | 'left' | 'right' | 'bottom'
  title?: string
  children: React.ReactNode
}

export interface PopupType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<PopupType, PopupProps>(({
  onHide = () => {},
  keyHide = true,
  bgHide = true,
  closeBtn = true,
  position = 'bottom',
  title = '',
  children,
}: PopupProps, ref) => {
  const theme = useTheme()
  const reducedMotion = useReducedMotion()
  const { keyboardShown, keyboardHeight } = useKeyboard()
  const statusBarHeight = useStatusbarHeight()

  const modalRef = useRef<ModalType>(null)
  const animTranslate = useRef(new Animated.Value(0)).current
  const animBackdrop = useRef(new Animated.Value(0)).current
  const isClosing = useRef(false)
  const sheetHeightRef = useRef(360)

  const getHiddenOffset = useCallback(() => {
    const distance = Math.max(sheetHeightRef.current, 260)
    if (position === 'top' || position === 'left') return -distance
    return distance
  }, [position])

  // 可逆退场：底部抽屉纯缓入滑回屏幕外，无回弹（遵循 ui-motion-skill 反廉价规范）
  const closeWithAnimation = useCallback(() => {
    if (isClosing.current) return
    isClosing.current = true
    const dur = reducedMotion ? 100 : MOTION_DUR.sheetExit
    Animated.parallel([
      Animated.timing(animTranslate, {
        toValue: reducedMotion ? 0 : getHiddenOffset(),
        duration: dur,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
      Animated.timing(animBackdrop, {
        toValue: 0,
        duration: dur,
        easing: MOTION_EASE.in,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosing.current = false
      modalRef.current?.setVisible(false)
    })
  }, [animBackdrop, animTranslate, getHiddenOffset, reducedMotion])

  useImperativeHandle(ref, () => ({
    setVisible(visible: boolean) {
      if (visible) {
        isClosing.current = false
        animTranslate.setValue(reducedMotion ? 0 : getHiddenOffset())
        animBackdrop.setValue(0)
        modalRef.current?.setVisible(true)
        Animated.parallel([
          Animated.timing(animTranslate, {
            toValue: 0,
            duration: reducedMotion ? 120 : MOTION_DUR.sheet,
            easing: MOTION_EASE.sheet,
            useNativeDriver: true,
          }),
          Animated.timing(animBackdrop, {
            toValue: 1,
            duration: reducedMotion ? 100 : MOTION_DUR.small,
            easing: MOTION_EASE.out,
            useNativeDriver: true,
          }),
        ]).start()
      } else {
        closeWithAnimation()
      }
    },
  }), [animBackdrop, animTranslate, closeWithAnimation, getHiddenOffset, reducedMotion])

  // 底部弹窗顶部抓手与标题区 1:1 跟手下滑收起手势
  const dragPanResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => position === 'bottom' && Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => {
      const dy = g.dy < 0 ? g.dy * 0.16 : g.dy
      animTranslate.setValue(dy)
      const progress = Math.max(0, Math.min(1, 1 - dy / Math.max(sheetHeightRef.current, 260)))
      animBackdrop.setValue(progress)
    },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 76 || g.vy > 0.65) {
        closeWithAnimation()
      } else {
        Animated.parallel([
          Animated.spring(animTranslate, {
            toValue: 0,
            speed: 24,
            bounciness: 4,
            useNativeDriver: true,
          }),
          Animated.timing(animBackdrop, {
            toValue: 1,
            duration: 160,
            easing: MOTION_EASE.out,
            useNativeDriver: true,
          }),
        ]).start()
      }
    },
  }), [animBackdrop, animTranslate, closeWithAnimation, position])

  const separatorColor = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(60, 60, 67, 0.12)'

  const closeBtnComponent = useMemo(() => closeBtn
    ? <TouchableOpacity
        activeOpacity={0.65}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={{ ...styles.closeBtn, backgroundColor: theme['c-primary-alpha-900'] }}
        onPress={closeWithAnimation}
      >
        <Icon name="close" style={{ color: theme['c-550'] }} size={11} />
      </TouchableOpacity>
    : null, [closeBtn, closeWithAnimation, theme])

  const [centeredViewStyle, modalViewStyle] = useMemo(() => {
    switch (position) {
      case 'top':
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            justifyContent: 'flex-start',
          },
          {
            width: '100%',
            maxHeight: '78%',
            minHeight: '20%',
          },
        ] as const
      case 'left':
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            flexDirection: 'row',
            justifyContent: 'flex-start',
          },
          {
            minWidth: '45%',
            maxWidth: '78%',
            height: '100%',
            paddingTop: statusBarHeight + 8,
            paddingBottom: 10,
            paddingHorizontal: 8,
          },
        ] as const
      case 'right':
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            flexDirection: 'row',
            justifyContent: 'flex-end',
          },
          {
            minWidth: '45%',
            maxWidth: '78%',
            height: '100%',
            paddingTop: statusBarHeight + 8,
            paddingBottom: 10,
            paddingHorizontal: 8,
          },
        ] as const
      case 'bottom':
      default:
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            justifyContent: 'flex-end',
          },
          {
            width: '100%',
            maxHeight: '78%',
            minHeight: '20%',
            paddingHorizontal: 8,
            paddingBottom: 8,
          },
        ] as const
    }
  }, [position, statusBarHeight])

  const sheetTransform = position === 'left' || position === 'right'
    ? [{ translateX: animTranslate }]
    : [{ translateY: animTranslate }]

  return (
    <Modal
      animationType="none"
      onHide={onHide}
      keyHide={false}
      bgHide={false}
      bgColor="transparent"
      onRequestClose={() => { if (keyHide) closeWithAnimation() }}
      ref={modalRef}
    >
      <View style={StyleSheet.absoluteFill}>
        <TouchableWithoutFeedback onPress={() => { if (bgHide) closeWithAnimation() }}>
          <Animated.View style={[styles.backdrop, { opacity: animBackdrop }]} />
        </TouchableWithoutFeedback>
        <View pointerEvents="box-none" style={{ ...styles.centeredView, ...centeredViewStyle, paddingBottom: keyboardShown ? keyboardHeight : 0 }}>
          <Animated.View
            onLayout={({ nativeEvent: { layout } }) => {
              if (layout.height > 0) sheetHeightRef.current = layout.height
            }}
            style={[
              styles.modalView,
              modalViewStyle,
              {
                opacity: reducedMotion ? animBackdrop : 1,
                transform: sheetTransform,
              },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <GlassSurface
              variant="sheet"
              borderRadius={position === 'bottom' ? 28 : 24}
              blurRadius={26}
              liveBlur
              style={position === 'left' || position === 'right' ? styles.glassSheetSide : styles.glassSheet}
            >
              <View {...(position === 'bottom' ? dragPanResponder.panHandlers : undefined)}>
                {position === 'bottom'
                  ? (
                      <View style={styles.grabberWrap}>
                        <View style={[styles.grabber, { backgroundColor: theme.isDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(17, 18, 24, 0.22)' }]} />
                      </View>
                    )
                  : null}
                <View style={{ ...styles.header, borderBottomColor: separatorColor }}>
                  <Text size={15} style={styles.title} numberOfLines={1}>{title}</Text>
                  {closeBtnComponent}
                </View>
              </View>
              {children}
            </GlassSurface>
          </Animated.View>
        </View>
      </View>
    </Modal>
  )
})
