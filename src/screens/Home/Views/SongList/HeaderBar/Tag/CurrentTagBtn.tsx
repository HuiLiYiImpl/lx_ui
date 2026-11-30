import { forwardRef, useImperativeHandle, useState } from 'react'
import { GlassSurface } from '@/components/common/GlassSurface'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

export interface CurrentTagBtnProps {
  onShowList: () => void
}

export interface CurrentTagBtnType {
  setCurrentTagInfo: (name: string) => void
}

export default forwardRef<CurrentTagBtnType, CurrentTagBtnProps>(({ onShowList }, ref) => {
  const t = useI18n()
  const theme = useTheme()
  const [name, setName] = useState('')

  useImperativeHandle(ref, () => ({
    setCurrentTagInfo(name) {
      if (!name) name = t('songlist_tag_default')
      setName(name)
    },
  }))

  return (
    <SpringPressable scaleTo={0.94} style={styles.wrap} onPress={onShowList}>
      <GlassSurface variant="pill" borderRadius={17} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.38} style={styles.btn}>
        <Text size={12.5} color={theme.isDark ? '#F5F5F7' : '#111218'} style={styles.sourceMenu} numberOfLines={1}>{name}</Text>
      </GlassSurface>
    </SpringPressable>
  )
})

const styles = createStyle({
  wrap: {
    justifyContent: 'center',
  },
  btn: {
    height: 34,
    maxWidth: 96,
    paddingHorizontal: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceMenu: {
    textAlign: 'center',
    fontWeight: '600',
  },
})
