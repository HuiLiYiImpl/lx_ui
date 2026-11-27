import { useState, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { Animated, View, TouchableOpacity } from 'react-native'

import { GlassSurface } from '@/components/common/GlassSurface'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import { scaleSizeH } from '@/utils/pixelRatio'

export type SelectMode = 'single' | 'range'

export const MULTI_SELECT_BAR_HEIGHT = scaleSizeH(44)

export interface MultipleModeBarProps {
  onSwitchMode: (mode: SelectMode) => void
  onSelectAll: (isAll: boolean) => void
  onExitSelectMode: () => void
}
export interface MultipleModeBarType {
  show: () => void
  setIsSelectAll: (isAll: boolean) => void
  setSwitchMode: (mode: SelectMode) => void
  exitSelectMode: () => void
}

export default forwardRef<MultipleModeBarType, MultipleModeBarProps>(({ onSelectAll, onSwitchMode, onExitSelectMode }, ref) => {
  const [visible, setVisible] = useState(false)
  const [animatePlayed, setAnimatPlayed] = useState(true)
  const animFade = useRef(new Animated.Value(0)).current
  const animTranslateY = useRef(new Animated.Value(0)).current
  const [selectMode, setSelectMode] = useState<SelectMode>('single')
  const [isSelectAll, setIsSelectAll] = useState(false)
  const theme = useTheme()

  useImperativeHandle(ref, () => ({
    show() {
      handleShow()
    },
    setIsSelectAll(isAll) {
      setIsSelectAll(isAll)
    },
    setSwitchMode(mode: SelectMode) {
      setSelectMode(mode)
    },
    exitSelectMode() {
      handleHide()
    },
  }))

  const handleShow = useCallback(() => {
    setVisible(true)
    setAnimatPlayed(false)
    requestAnimationFrame(() => {
      animTranslateY.setValue(-16)

      Animated.parallel([
        Animated.timing(animFade, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(animTranslateY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setAnimatPlayed(true)
      })
    })
  }, [animFade, animTranslateY])

  const handleHide = useCallback(() => {
    setAnimatPlayed(false)
    Animated.parallel([
      Animated.timing(animFade, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(animTranslateY, {
        toValue: -16,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(finished => {
      if (!finished) return
      setVisible(false)
      setAnimatPlayed(true)
    })
  }, [animFade, animTranslateY])

  const animaStyle = useMemo(() => ({
    ...styles.container,
    opacity: animFade,
    transform: [
      { translateY: animTranslateY },
    ],
  }), [animFade, animTranslateY])

  const handleSelectAll = useCallback(() => {
    const selectAll = !isSelectAll
    setIsSelectAll(selectAll)
    onSelectAll(selectAll)
  }, [isSelectAll, onSelectAll])

  const activePillBg = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 18, 24, 0.08)'
  const inkColor = theme.isDark ? '#F5F5F7' : '#111218'

  const component = useMemo(() => {
    return (
      <Animated.View style={animaStyle}>
        <GlassSurface variant="dock" borderRadius={18} blurRadius={22} liveBlur style={[styles.glassBar, { height: MULTI_SELECT_BAR_HEIGHT }]}>
          <View style={styles.switchBtn}>
            <Button onPress={() => { onSwitchMode('single') }} style={[styles.modeBtn, selectMode == 'single' && { backgroundColor: activePillBg }]}>
              <Text size={13} color={selectMode == 'single' ? theme['c-primary'] : inkColor} style={selectMode == 'single' ? styles.activeText : styles.btnText}>
                {global.i18n.t('list_select_single')}
              </Text>
            </Button>
            <Button onPress={() => { onSwitchMode('range') }} style={[styles.modeBtn, selectMode == 'range' && { backgroundColor: activePillBg }]}>
              <Text size={13} color={selectMode == 'range' ? theme['c-primary'] : inkColor} style={selectMode == 'range' ? styles.activeText : styles.btnText}>
                {global.i18n.t('list_select_range')}
              </Text>
            </Button>
          </View>
          <TouchableOpacity activeOpacity={0.65} onPress={handleSelectAll} style={styles.btn}>
            <Text size={13} color={theme['c-primary']} style={styles.activeText}>{global.i18n.t(isSelectAll ? 'list_select_unall' : 'list_select_all')}</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.65} onPress={onExitSelectMode} style={styles.btn}>
            <Text size={13} color={inkColor} style={styles.btnText}>{global.i18n.t('list_select_cancel')}</Text>
          </TouchableOpacity>
        </GlassSurface>
      </Animated.View>
    )
  }, [activePillBg, animaStyle, selectMode, theme, inkColor, handleSelectAll, isSelectAll, onExitSelectMode, onSwitchMode])

  return !visible && animatePlayed ? null : component
})

const styles = createStyle({
  container: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: 6,
    zIndex: 10,
    elevation: 12,
  },
  glassBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  switchBtn: {
    flexDirection: 'row',
    flex: 1,
    gap: 4,
  },
  modeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontWeight: '500',
  },
  activeText: {
    fontWeight: '700',
  },
})
