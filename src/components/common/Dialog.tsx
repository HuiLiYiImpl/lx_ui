import { useCallback, useImperativeHandle, forwardRef, useMemo, useRef } from 'react'
import { Animated, StyleSheet, TouchableWithoutFeedback, View, TouchableOpacity } from 'react-native'

import Modal, { type ModalType } from './Modal'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { MOTION_DUR, MOTION_EASE, useReducedMotion } from '@/components/common/Motion'
import { useKeyboard } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'

const styles = createStyle({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalView: {
    maxWidth: '92%',
    minWidth: '72%',
    maxHeight: '80%',
  },
  glassBody: {
    width: '100%',
    maxHeight: '100%',
    flexShrink: 1,
  },
  glassBodyFill: {
    width: '100%',
    flex: 1,
  },
  header: {
    flexGrow: 0,
    flexShrink: 0,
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
    width: 28,
    height: 28,
    borderRadius: 14,
    flexGrow: 0,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
})

export interface DialogProps {
  onHide?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  title?: string
  children: React.ReactNode | React.ReactNode[]
  height?: number | `${number}%`
}

export interface DialogType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<DialogType, DialogProps>(({
  onHide,
  keyHide = true,
  bgHide = true,
  closeBtn = true,
  title = '',
  children,
  height,
}: DialogProps, ref) => {
  const theme = useTheme()
  const reducedMotion = useReducedMotion()
  const { keyboardShown, keyboardHeight } = useKeyboard()
  const modalRef = useRef<ModalType>(null)
  const animScale = useRef(new Animated.Value(0.88)).current
  const animOpacity = useRef(new Animated.Value(0)).current
  const animBackdrop = useRef(new Animated.Value(0)).current
  const isClosing = useRef(false)

  // 可逆关闭动效：先执行缓入缩回退场，再卸载弹窗
  const closeWithAnimation = useCallback(() => {
    if (isClosing.current) return
    isClosing.current = true
    const dur = reducedMotion ? 100 : MOTION_DUR.exitFast
    Animated.parallel([
      Animated.timing(animScale, {
        toValue: reducedMotion ? 1 : 0.92,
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
  }, [animBackdrop, animOpacity, animScale, reducedMotion])

  useImperativeHandle(ref, () => ({
    setVisible(visible: boolean) {
      if (visible) {
        isClosing.current = false
        animScale.setValue(reducedMotion ? 1 : 0.88)
        animOpacity.setValue(0)
        animBackdrop.setValue(0)
        modalRef.current?.setVisible(true)
        Animated.parallel([
          reducedMotion
            ? Animated.timing(animScale, { toValue: 1, duration: 100, useNativeDriver: true })
            : Animated.spring(animScale, {
              toValue: 1,
              speed: 24,
              bounciness: 5,
              useNativeDriver: true,
            }),
          Animated.timing(animOpacity, {
            toValue: 1,
            duration: reducedMotion ? 100 : MOTION_DUR.small,
            easing: MOTION_EASE.out,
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
  }), [animBackdrop, animOpacity, animScale, closeWithAnimation, reducedMotion])

  const separatorColor = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(60, 60, 67, 0.12)'

  const closeBtnComponent = useMemo(() => {
    return closeBtn
      ? <TouchableOpacity
          activeOpacity={0.65}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={{ ...styles.closeBtn, backgroundColor: theme['c-primary-alpha-900'] }}
          onPress={closeWithAnimation}
        >
          <Icon name="close" color={theme['c-550']} size={11} />
        </TouchableOpacity>
      : null
  }, [closeBtn, closeWithAnimation, theme])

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
        <View pointerEvents="box-none" style={{ ...styles.centeredView, paddingBottom: keyboardShown ? keyboardHeight : 0 }}>
          <Animated.View
            style={[
              styles.modalView,
              {
                height,
                opacity: animOpacity,
                transform: [{ scale: animScale }],
              },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <GlassSurface variant="sheet" borderRadius={24} blurRadius={26} liveBlur style={height ? styles.glassBodyFill : styles.glassBody}>
              {(title || closeBtn)
                ? (
                    <View style={{ ...styles.header, borderBottomColor: separatorColor }}>
                      <Text style={styles.title} size={15} color={theme['c-font']} numberOfLines={1}>{title}</Text>
                      {closeBtnComponent}
                    </View>
                  )
                : null}
              {children}
            </GlassSurface>
          </Animated.View>
        </View>
      </View>
    </Modal>
  )
})
