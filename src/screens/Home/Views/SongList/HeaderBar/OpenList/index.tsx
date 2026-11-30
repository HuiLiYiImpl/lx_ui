import { useRef, forwardRef, useImperativeHandle } from 'react'
import { GlassSurface } from '@/components/common/GlassSurface'
import { SpringPressable } from '@/components/common/Motion'
import Modal, { type ModalType } from './Modal'
import { type Source } from '@/store/songlist/state'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'

export interface OpenListType {
  setInfo: (source: Source) => void
}

export default forwardRef<OpenListType, {}>((props, ref) => {
  const t = useI18n()
  const theme = useTheme()
  const modalRef = useRef<ModalType>(null)
  const songlistInfoRef = useRef<{ source: Source }>({ source: 'kw' })

  useImperativeHandle(ref, () => ({
    setInfo(source) {
      songlistInfoRef.current.source = source
    },
  }))

  const handleOpenSonglist = (id: string) => {
    navigations.pushSonglistDetailScreen(commonState.componentIds.home!, {
      play_count: undefined,
      id,
      author: '',
      name: '',
      img: undefined,
      desc: undefined,
      source: songlistInfoRef.current.source,
    })
  }

  return (
    <>
      <SpringPressable scaleTo={0.94} style={styles.wrap} onPress={() => modalRef.current?.show(songlistInfoRef.current.source)}>
        <GlassSurface variant="pill" borderRadius={17} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.38} style={styles.button}>
          <Text size={12.5} color={theme.isDark ? '#F5F5F7' : '#111218'} style={styles.label}>{t('songlist_open')}</Text>
        </GlassSurface>
      </SpringPressable>
      <Modal ref={modalRef} onOpenId={handleOpenSonglist} />
    </>
  )
})

const styles = createStyle({
  wrap: {
    justifyContent: 'center',
  },
  button: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  label: {
    fontWeight: '600',
  },
})
