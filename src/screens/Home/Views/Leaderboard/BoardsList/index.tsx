import { forwardRef, useImperativeHandle, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { GlassSurface } from '@/components/common/GlassSurface'
import List, { type ListType, type ListProps } from './List'
import ListMenu, { type ListMenuType, type Position } from './ListMenu'
import { type BoardItem } from '@/store/leaderboard/state'

export interface BoardsListProps {
  onBoundChange: (listId: string) => void
  onPlay: (listId: string) => void
  onCollect: (listId: string, name: string) => void
}
export interface BoardsListType {
  setList: (list: BoardItem[], activeId: string) => void
}

export default forwardRef<BoardsListType, BoardsListProps>(({ onBoundChange, onPlay, onCollect }, ref) => {
  const listRef = useRef<ListType>(null)
  const listMenuRef = useRef<ListMenuType>(null)

  useImperativeHandle(ref, () => ({
    setList(list, listId) {
      listRef.current?.setList(list, listId)
    },
  }), [])

  const handleShowMenu: ListProps['onShowMenu'] = ({ listId, name, index }, position: Position) => {
    listMenuRef.current?.show({
      listId,
      index,
      name,
    }, position)
  }

  return (
    <View style={styles.outer}>
      <GlassSurface variant="drawer" borderRadius={24} blurRadius={26} liveBlur style={styles.container}>
        <List
          ref={listRef}
          onBoundChange={onBoundChange}
          onShowMenu={handleShowMenu} />
        <ListMenu
          ref={listMenuRef}
          onHideMenu={() => listRef.current?.hideMenu()}
          onPlay={({ listId }) => { onPlay(listId) }}
          onCollect={({ listId, name }) => { onCollect(listId, name) }}
        />
      </GlassSurface>
    </View>
  )
})

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 148,
  },
  container: {
    flex: 1,
    paddingVertical: 8,
  },
})
