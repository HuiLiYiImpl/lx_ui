import { useMemo } from 'react'
import { AnimatedSegmentedControl } from '@/components/common/Motion'
import { updateSetting } from '@/core/common'
import { TRY_QUALITYS_LIST } from '@/core/music/utils'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import SubTitle from '../../components/SubTitle'

const qualities: LX.Quality[] = [...TRY_QUALITYS_LIST, '128k'].reverse() as LX.Quality[]

export function QualityOptions() {
  const current = useSettingValue('player.playQuality')
  const theme = useTheme()
  const options = useMemo(() => qualities.map(q => ({ id: q, label: q })), [])

  return (
    <AnimatedSegmentedControl
      options={options}
      activeId={current}
      onChange={(quality) => { updateSetting({ 'player.playQuality': quality }) }}
      trackColor={theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(118, 118, 128, 0.12)'}
      pillColor={theme['c-content-background']}
      activeTextColor={theme['c-primary-dark-100']}
      inactiveTextColor={theme['c-550']}
      fontSize={11.5}
      minHeight={34}
      accessibilityRole="radio"
    />
  )
}

export default function PlayHighQuality() {
  const t = useI18n()
  return (
    <SubTitle title={t('setting_play_play_quality')}>
      <QualityOptions />
    </SubTitle>
  )
}
