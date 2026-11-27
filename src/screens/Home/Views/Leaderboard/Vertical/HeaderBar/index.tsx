import { forwardRef, useImperativeHandle, useRef } from 'react'
import { type BoardItem } from '@/store/leaderboard/state'
import ActiveListName, { type ActiveListNameType } from './ActiveListName'
import { setActiveLeaderboardSource } from './SourceSelector'

export interface HeaderBarProps {
  onSelectBoard: (boardId: string) => void
  onShowBound: () => void
}

export interface HeaderBarType {
  setBound: (source: LX.OnlineSource, list: BoardItem[], activeId: string) => void
}

export default forwardRef<HeaderBarType, HeaderBarProps>(({ onSelectBoard, onShowBound }, ref) => {
  const strip = useRef<ActiveListNameType>(null)

  useImperativeHandle(ref, () => ({
    setBound(source, list, activeId) {
      setActiveLeaderboardSource(source)
      strip.current?.setBoards(list, activeId)
    },
  }), [])

  return <ActiveListName ref={strip} onSelectBoard={onSelectBoard} onShowBound={onShowBound} />
})
