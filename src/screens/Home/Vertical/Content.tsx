import { memo, useEffect, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import DrawerNav from './DrawerNav'
import Header from './Header'
import HomeAuraBackdrop from './HomeAuraBackdrop'
import Main from './Main'
import BottomNav from './BottomNav'
import PlayerBar from '@/components/player/PlayerBar'
import { useNavActiveId } from '@/store/common/hook'
import { useSettingValue } from '@/store/setting/hook'
import { COMPONENT_IDS } from '@/config/constant'
import DrawerLayoutFixed, { type DrawerLayoutFixedType } from '@/components/common/DrawerLayoutFixed'
import { scaleSizeW } from '@/utils/pixelRatio'

const MAX_WIDTH = scaleSizeW(300)

// 设置页全屏沉浸浏览，不显示底部悬浮播放栏与导航栏
const FloatingDock = memo(() => {
  const activeId = useNavActiveId()
  if (activeId === 'nav_setting') return null

  return (
    <View pointerEvents="box-none" style={styles.floatingDock}>
      <PlayerBar isHome />
      <BottomNav />
    </View>
  )
})

const Content = () => {
  const drawer = useRef<DrawerLayoutFixedType>(null)
  const drawerLayoutPosition = useSettingValue('common.drawerLayoutPosition')

  useEffect(() => {
    const changeVisible = (visible: boolean) => {
      if (visible) {
        drawer.current?.openDrawer()
      } else {
        drawer.current?.closeDrawer()
      }
    }

    global.app_event.on('changeMenuVisible', changeVisible)

    return () => {
      global.app_event.off('changeMenuVisible', changeVisible)
    }
  }, [])

  const navigationView = () => <DrawerNav />

  return (
    <DrawerLayoutFixed
      ref={drawer}
      widthPercentage={0.78}
      widthPercentageMax={MAX_WIDTH}
      visibleNavNames={[COMPONENT_IDS.home]}
      drawerPosition={drawerLayoutPosition}
      drawerBackgroundColor="transparent"
      renderNavigationView={navigationView}
    >
      <View style={styles.root}>
        <HomeAuraBackdrop />
        <Header />
        <Main />
        <FloatingDock />
      </View>
    </DrawerLayoutFixed>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  floatingDock: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 10,
    gap: 10,
    zIndex: 20,
    elevation: 16,
  },
})

export default Content
