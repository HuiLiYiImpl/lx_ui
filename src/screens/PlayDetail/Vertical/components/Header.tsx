import { memo, useRef } from 'react'
import { View } from 'react-native'

import { pop } from '@/navigation'
import { GlassSurface } from '@/components/common/GlassSurface'
import { SpringPressable } from '@/components/common/Motion'
import StatusBar from '@/components/common/StatusBar'
import { useTheme } from '@/store/theme/hook'
import { Icon } from '@/components/common/Icon'
import { scaleSizeH } from '@/utils/pixelRatio'
import { HEADER_HEIGHT as _HEADER_HEIGHT, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import commonState from '@/store/common/state'
import SettingPopup, { type SettingPopupType } from '../../components/SettingPopup'
import { useStatusbarHeight } from '@/store/common/hook'
import TimeoutExitBtn from './TimeoutExitBtn'
import { createStyle } from '@/utils/tools'

export const HEADER_HEIGHT = scaleSizeH(_HEADER_HEIGHT)

export default memo(() => {
  const theme = useTheme()
  const popupRef = useRef<SettingPopupType>(null)
  const statusBarHeight = useStatusbarHeight()

  const back = () => {
    void pop(commonState.componentIds.playDetail!)
  }
  const showSetting = () => {
    popupRef.current?.show()
  }

  return (
    <View style={{ height: HEADER_HEIGHT + statusBarHeight, paddingTop: statusBarHeight }} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}>
      <StatusBar />
      <View style={styles.container}>
        <SpringPressable scaleTo={0.86} style={styles.btn} onPress={back}>
          <GlassSurface variant="circle" borderRadius={19} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.42} style={styles.circle}>
            <View style={styles.iconDown}>
              <Icon name="chevron-left" color={theme['c-font']} size={17} />
            </View>
          </GlassSurface>
        </SpringPressable>
        <View style={styles.spacer} />
        <View style={styles.rightGroup}>
          <TimeoutExitBtn />
          <SpringPressable scaleTo={0.86} style={styles.btn} onPress={showSetting}>
            <GlassSurface variant="circle" borderRadius={19} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.42} style={styles.circle}>
              <Icon name="slider" color={theme['c-font']} size={16} />
            </GlassSurface>
          </SpringPressable>
        </View>
        <View pointerEvents="none" style={styles.grabberWrap}>
          <View style={[styles.grabber, { backgroundColor: theme.isDark ? 'rgba(255, 255, 255, 0.30)' : 'rgba(17, 18, 24, 0.22)' }]} />
        </View>
      </View>
      <SettingPopup ref={popupRef} direction="vertical" />
    </View>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 12,
  },
  btn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDown: {
    transform: [{ rotate: '-90deg' }],
  },
  spacer: {
    flex: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  grabberWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
})
