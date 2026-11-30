import { memo, useRef } from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import BrandLogo from '@/components/common/BrandLogo'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import TimeoutExitEditModal, { type TimeoutExitEditModalType, useTimeInfo } from '@/components/TimeoutExitEditModal'
import { exitApp, setNavActiveId } from '@/core/common'
import { useI18n } from '@/lang'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { type InitState } from '@/store/common/state'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { confirmDialog, exitApp as backHome } from '@/utils/tools'
import { QualityOptions } from '../Views/Setting/settings/Player/PlayHighQuality'
import { HOME_TABS } from './BottomNav'

type MenuId = InitState['navActiveId'] | 'nav_exit' | 'back_home'

const closeDrawer = () => { global.app_event.changeMenuVisible(false) }

const MenuItem = ({ id, icon, onPress }: { id: MenuId, icon: string, onPress: (id: MenuId) => void }) => {
  const t = useI18n()
  const theme = useTheme()
  const selected = id === useNavActiveId()
  const iconColor = selected ? theme['c-primary'] : (theme.isDark ? 'rgba(245, 245, 247, 0.72)' : '#3A3A44')
  const textColor = selected ? theme['c-primary-dark-100'] : (theme.isDark ? '#F5F5F7' : '#111218')
  const activeBg = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(17, 18, 24, 0.06)'

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected }}
      activeOpacity={0.65}
      style={[styles.item, selected && { backgroundColor: activeBg }]}
      onPress={() => { onPress(id) }}
    >
      <Icon name={icon} rawSize={19} color={iconColor} />
      <Text size={15} color={textColor} style={[styles.label, selected && styles.labelSelected]}>{t(id)}</Text>
      {id === 'nav_setting' ? <Icon name="chevron-right" rawSize={12} color={theme['c-400']} /> : null}
    </TouchableOpacity>
  )
}

export default memo(() => {
  const theme = useTheme()
  const t = useI18n()
  const statusBarHeight = useStatusbarHeight()
  const showBackBtn = useSettingValue('common.showBackBtn')
  const showExitBtn = useSettingValue('common.showExitBtn')
  const timeInfo = useTimeInfo()
  const timer = useRef<TimeoutExitEditModalType>(null)

  const handlePress = (id: MenuId) => {
    switch (id) {
      case 'nav_exit':
        void confirmDialog({
          message: t('exit_app_tip'),
          confirmButtonText: t('list_remove_tip_button'),
        }).then(confirmed => {
          if (confirmed) exitApp('Exit Btn')
        })
        return
      case 'back_home':
        backHome()
        return
    }

    closeDrawer()
    setNavActiveId(id)
  }

  const innerCardBg = theme.isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.56)'
  const innerBorder = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(17, 18, 24, 0.07)'
  const inkColor = theme.isDark ? '#F5F5F7' : '#111218'

  return (
    <View style={[styles.drawerOuter, { paddingTop: statusBarHeight + 8 }]}>
      <GlassSurface variant="drawer" borderRadius={28} blurRadius={28} liveBlur glowColor={theme['c-primary']} glowIntensity={0.28} style={styles.drawerGlass}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <BrandLogo size={40} />
            <Text size={19} color={inkColor} style={styles.name} numberOfLines={1}>LX Music</Text>
            <SpringPressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              scaleTo={0.88}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={closeDrawer}
            >
              <View style={[styles.close, { backgroundColor: innerCardBg, borderColor: innerBorder }]}>
                <Icon name="close" rawSize={13} color={inkColor} />
              </View>
            </SpringPressable>
          </View>

          <MenuItem id="nav_setting" icon="setting" onPress={handlePress} />

          <View style={[styles.audio, { backgroundColor: innerCardBg, borderColor: innerBorder }]}>
            <Text size={12} color={theme['c-550']} style={styles.sectionTitle}>{t('setting_play_play_quality')}</Text>
            <QualityOptions />
            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.65}
              style={[styles.timer, { borderTopColor: innerBorder }]}
              onPress={() => { timer.current?.show() }}
            >
              <Icon name="music_time" rawSize={17} color={timeInfo.active ? theme['c-primary'] : theme['c-550']} />
              <Text size={13.5} color={timeInfo.active ? theme['c-primary-dark-100'] : inkColor} style={styles.label}>
                {t(timeInfo.active ? 'timeout_exit_btn_update' : 'timeout_exit_tip_off')}
              </Text>
              <Icon name="chevron-right" rawSize={12} color={theme['c-400']} />
            </TouchableOpacity>
          </View>

          <View style={styles.navGroup}>
            {HOME_TABS.map(({ id, icon }) => <MenuItem key={id} id={id} icon={icon} onPress={handlePress} />)}
            {showBackBtn ? <MenuItem id="back_home" icon="home" onPress={handlePress} /> : null}
            {showExitBtn ? <MenuItem id="nav_exit" icon="exit2" onPress={handlePress} /> : null}
          </View>
        </ScrollView>
      </GlassSurface>
      <TimeoutExitEditModal ref={timer} timeInfo={timeInfo} />
    </View>
  )
})

const styles = StyleSheet.create({
  drawerOuter: {
    flex: 1,
    paddingHorizontal: 10,
    paddingBottom: 12,
  },
  drawerGlass: {
    flex: 1,
  },
  content: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 14 },
  name: { flex: 1, fontWeight: '800', letterSpacing: -0.5 },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audio: {
    borderRadius: 18,
    marginVertical: 10,
    padding: 12,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { fontWeight: '600', paddingHorizontal: 2 },
  navGroup: { gap: 2 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 12,
  },
  label: { flexShrink: 1, flexGrow: 1, fontWeight: '500' },
  labelSelected: { fontWeight: '700' },
  timer: {
    minHeight: 42,
    paddingTop: 6,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
})
