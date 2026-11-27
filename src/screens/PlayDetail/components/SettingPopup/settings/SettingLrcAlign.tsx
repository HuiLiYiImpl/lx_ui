import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import { AnimatedSegmentedControl } from '@/components/common/Motion'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import styles from './style'

type Align_Type = LX.AppSetting['playDetail.style.align']

const ALIGN_LIST = [
  'left',
  'center',
  'right',
] as const

export default () => {
  const t = useI18n()
  const theme = useTheme()
  const activeId = useSettingValue('playDetail.style.align')
  const list = useMemo(() => {
    return ALIGN_LIST.map(id => ({ id, label: t(`play_detail_setting_lrc_align_${id}`) }))
  }, [t])

  const setPosition = (id: Align_Type) => {
    if (id !== activeId) updateSetting({ 'playDetail.style.align': id })
  }

  return (
    <View style={styles.container}>
      <Text size={13.5} color={theme['c-550']} style={localStyles.title}>{t('play_detail_setting_lrc_align')}</Text>
      <AnimatedSegmentedControl
        options={list}
        activeId={activeId}
        onChange={setPosition}
        trackColor={theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(118, 118, 128, 0.12)'}
        pillColor={theme['c-content-background']}
        activeTextColor={theme['c-primary-dark-100']}
        inactiveTextColor={theme['c-550']}
        fontSize={13}
        minHeight={34}
        style={localStyles.segmented}
      />
    </View>
  )
}

const localStyles = StyleSheet.create({
  title: {
    fontWeight: '600',
    marginBottom: 8,
  },
  segmented: {
    alignSelf: 'stretch',
  },
})
