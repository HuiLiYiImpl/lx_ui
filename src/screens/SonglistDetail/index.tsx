import { useEffect, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import MusicList, { type MusicListType } from './MusicList'
import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import HomeAuraBackdrop from '@/screens/Home/Vertical/HomeAuraBackdrop'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import { type ListInfoItem } from '@/store/songlist/state'
import PlayerBar from '@/components/player/PlayerBar'
import { ListInfoContext } from './state'

export default ({ componentId, info }: { componentId: string, info: ListInfoItem }) => {
  const musicListRef = useRef<MusicListType>(null)
  const isUnmountedRef = useRef(false)

  useEffect(() => {
    setComponentId(COMPONENT_IDS.songlistDetail, componentId)

    isUnmountedRef.current = false

    musicListRef.current?.loadList(info.source, info.id)

    return () => {
      isUnmountedRef.current = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <PageContent>
      <StatusBar />
      <View style={styles.root}>
        <HomeAuraBackdrop />
        <ListInfoContext.Provider value={info}>
          <MusicList ref={musicListRef} componentId={componentId} />
        </ListInfoContext.Provider>
        <View pointerEvents="box-none" style={styles.floatingPlayer}>
          <PlayerBar />
        </View>
      </View>
    </PageContent>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  floatingPlayer: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    zIndex: 20,
    elevation: 16,
  },
})
