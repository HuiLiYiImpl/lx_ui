import { StyleSheet, View } from 'react-native'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { SpringPressable } from '@/components/common/Motion'
import StatusBar from '@/components/common/StatusBar'
import Text from '@/components/common/Text'
import { setNavActiveId } from '@/core/common'
import { useI18n } from '@/lang'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import commonState from '@/store/common/state'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { LeaderboardSourceDropdown } from '../Views/Leaderboard/Vertical/HeaderBar/SourceSelector'
import SearchTypeSelector from '../Views/Search/SearchTypeSelector'

export default function Header() {
  const theme = useTheme()
  const id = useNavActiveId()
  const statusBarHeight = useStatusbarHeight()
  const drawerPosition = useSettingValue('common.drawerLayoutPosition')
  const t = useI18n()
  const isSettings = id === 'nav_setting'
  const inkColor = theme.isDark ? '#F5F5F7' : '#111218'

  return (
    <>
      <StatusBar />
      <View style={{ paddingTop: statusBarHeight + 4 }}>
        <View style={[styles.topBar, !isSettings && drawerPosition === 'right' && styles.rightDrawer]}>
          <SpringPressable
            accessibilityRole="button"
            accessibilityLabel={t(isSettings ? 'back' : 'nav_menu')}
            scaleTo={0.88}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            onPress={() => {
              if (isSettings) setNavActiveId(commonState.lastNavActiveId)
              else global.app_event.changeMenuVisible(true)
            }}
          >
            <GlassSurface variant="circle" borderRadius={21} blurRadius={18} glowColor={theme['c-primary']} glowIntensity={0.44} style={styles.circleBtn}>
              <Icon name={isSettings ? 'chevron-left' : 'menu'} rawSize={18} color={inkColor} />
            </GlassSurface>
          </SpringPressable>

          <View style={styles.spacer} />

          {!isSettings
            ? (
                <SpringPressable
                  accessibilityRole="button"
                  accessibilityLabel={t('nav_setting')}
                  scaleTo={0.88}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  onPress={() => { setNavActiveId('nav_setting') }}
                >
                  <GlassSurface
                    variant="circle"
                    borderRadius={21}
                    blurRadius={18}
                    tintColor={theme.isDark ? 'rgba(255, 214, 102, 0.20)' : 'rgba(255, 224, 96, 0.62)'}
                    glowColor="#F59E0B"
                    glowIntensity={0.62}
                    style={styles.circleBtn}
                  >
                    <Icon name="setting" rawSize={18} color={inkColor} />
                  </GlassSurface>
                </SpringPressable>
              )
            : null}
        </View>

        <View style={styles.titleRow}>
          <Text accessibilityRole="header" numberOfLines={1} size={30} color={inkColor} style={styles.title}>{t(id)}</Text>
          {id === 'nav_top' ? <LeaderboardSourceDropdown /> : null}
          {id === 'nav_search' ? <SearchTypeSelector /> : null}
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightDrawer: { flexDirection: 'row-reverse' },
  spacer: { flex: 1 },
  circleBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    paddingHorizontal: 18,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    fontWeight: '800',
    letterSpacing: -0.9,
  },
})
