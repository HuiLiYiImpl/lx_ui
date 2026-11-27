import { useI18n } from '@/lang'
import { memo } from 'react'

import PlaylistImport from '../../components/PlaylistImport'
import Section from '../../components/Section'
import Part from './Part'
// import MaxCache from './MaxCache'

export default memo(() => {
  const t = useI18n()

  return (
    <Section title={t('setting_backup')}>
      <Part />
      <PlaylistImport />
      {/* <MaxCache /> */}
    </Section>
  )
})
