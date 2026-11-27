import { useEffect, useRef } from 'react'
import { View } from 'react-native'
import { createStyle, toast } from '@/utils/tools'

import MusicList, { type MusicListType } from '../MusicList'
import { getLeaderboardSetting, saveLeaderboardSetting } from '@/utils/data'
import DrawerLayoutFixed, { type DrawerLayoutFixedType } from '@/components/common/DrawerLayoutFixed'
import HeaderBar, { type HeaderBarType } from './HeaderBar'
import { registerLeaderboardSourceHandler, setActiveLeaderboardSource } from './HeaderBar/SourceSelector'
import { scaleSizeW } from '@/utils/pixelRatio'
import BoardsList, { type BoardsListType, type BoardsListProps } from '../BoardsList'
import type { InitState as CommonState } from '@/store/common/state'
import settingState from '@/store/setting/state'
import { getBoardsList } from '@/core/leaderboard'
import { COMPONENT_IDS } from '@/config/constant'
import { handleCollect, handlePlay } from '../listAction'
import boardState from '@/store/leaderboard/state'
import { useI18n } from '@/lang'

const MAX_WIDTH = scaleSizeW(200)

export default () => {
  const drawer = useRef<DrawerLayoutFixedType>(null)
  const t = useI18n()
  const musicListRef = useRef<MusicListType>(null)
  const isUnmountedRef = useRef(false)
  const boardsListRef = useRef<BoardsListType>(null)
  const headerBarRef = useRef<HeaderBarType>(null)
  const boundInfo = useRef<{ source: LX.OnlineSource, id: string | null }>({ source: 'kw', id: null })
  const sourceRequest = useRef(0)

  const handleBoundChange = (source: LX.OnlineSource, id: string) => {
    musicListRef.current?.loadList(source, id)
    void saveLeaderboardSetting({
      source,
      boardId: id,
    })
  }
  const onBoundChange: BoardsListProps['onBoundChange'] = (id) => {
    const { source } = boundInfo.current
    boundInfo.current.id = id
    void getBoardsList(source).then(list => {
      requestAnimationFrame(() => {
        if (boundInfo.current.id !== id) return
        boardsListRef.current?.setList(list, id)
        headerBarRef.current?.setBound(source, list, id)
      })
    }).catch(() => { toast(t('list_error')) })
    handleBoundChange(source, id)
    requestAnimationFrame(() => {
      drawer.current?.closeDrawer()
    })
  }
  const onPlay: BoardsListProps['onPlay'] = (id) => {
    const detail = boardState.listDetailInfo
    void handlePlay(id, detail.id === id ? detail.list : undefined).catch(() => { toast(t('list_error')) })
  }
  const onCollect: BoardsListProps['onCollect'] = (id, name) => {
    void handleCollect(id, name, boundInfo.current.source)
  }
  const onShowBound = () => {
    requestAnimationFrame(() => {
      drawer.current?.openDrawer()
    })
  }
  const onSourceChange = (source: LX.OnlineSource) => {
    const request = ++sourceRequest.current
    if (source === boundInfo.current.source && boardState.boards[source]) return

    void getBoardsList(source).then(list => {
      if (request !== sourceRequest.current || isUnmountedRef.current) return
      const board = list[0]
      if (!board) {
        setActiveLeaderboardSource(boundInfo.current.source)
        toast(t('list_error'))
        return
      }
      boundInfo.current = { source, id: board.id }
      boardsListRef.current?.setList(list, board.id)
      headerBarRef.current?.setBound(source, list, board.id)
      handleBoundChange(source, board.id)
    }).catch(() => {
      if (request === sourceRequest.current && !isUnmountedRef.current) {
        setActiveLeaderboardSource(boundInfo.current.source)
        toast(t('list_error'))
      }
    })
  }
  const onSourceChangeRef = useRef(onSourceChange)
  onSourceChangeRef.current = onSourceChange

  const navigationView = () => {
    return (
      <BoardsList
        ref={boardsListRef}
        onBoundChange={onBoundChange}
        onCollect={onCollect}
        onPlay={onPlay}
      />
    )
  }

  useEffect(() => {
    const handleFixDrawer = (id: CommonState['navActiveId']) => {
      if (id == 'nav_top') drawer.current?.fixWidth()
    }
    global.state_event.on('navActiveIdUpdated', handleFixDrawer)
    registerLeaderboardSourceHandler(source => { onSourceChangeRef.current(source) })

    isUnmountedRef.current = false
    void getLeaderboardSetting().then(({ source, boardId }) => {
      if (isUnmountedRef.current || boundInfo.current.id) return
      boundInfo.current.source = source
      boundInfo.current.id = boardId
      headerBarRef.current?.setBound(source, [], boardId)
      void getBoardsList(source).then(list => {
        if (isUnmountedRef.current || boundInfo.current.id !== boardId) return
        boardsListRef.current?.setList(list, boardId)
        headerBarRef.current?.setBound(source, list, boardId)
      }).catch(() => {
        if (!isUnmountedRef.current && boundInfo.current.id === boardId) toast(global.i18n.t('list_error'))
      })
      musicListRef.current?.loadList(source, boardId)
    })

    return () => {
      global.state_event.off('navActiveIdUpdated', handleFixDrawer)
      registerLeaderboardSourceHandler(null)
      isUnmountedRef.current = true
    }
  }, [])

  return (
    <DrawerLayoutFixed
      ref={drawer}
      visibleNavNames={[COMPONENT_IDS.home]}
      widthPercentage={0.82}
      widthPercentageMax={MAX_WIDTH}
      drawerPosition={settingState.setting['common.drawerLayoutPosition']}
      renderNavigationView={navigationView}
      drawerBackgroundColor="transparent"
      style={{ elevation: 1 }}
    >
      <View style={styles.container}>
        <HeaderBar ref={headerBarRef} onSelectBoard={onBoundChange} onShowBound={onShowBound} />
        <MusicList
          ref={musicListRef}
          onPlayAll={() => {
            const id = boundInfo.current.id
            if (id) onPlay(id)
          }}
        />
      </View>
    </DrawerLayoutFixed>
  )
}

const styles = createStyle({
  container: {
    width: '100%',
    flex: 1,
    flexDirection: 'column',
  },
})
