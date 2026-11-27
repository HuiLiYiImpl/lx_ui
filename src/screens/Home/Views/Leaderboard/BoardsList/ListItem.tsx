import { useCallback, useRef } from 'react'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import Button, { type BtnType } from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import { type BoardItem } from '@/store/leaderboard/state'
import { Icon } from '@/components/common/Icon'

// index={index}
// longPressIndex={longPressIndex}
// activeId={activeId}
// showMenu={showMenu}
// onBoundChange={handleBoundChange}
export interface ListItemProps {
  item: BoardItem
  index: number
  longPressIndex: number
  activeId: string
  onShowMenu: (id: string, name: string, index: number, position: { x: number, y: number, w: number, h: number }) => void
  onBoundChange: (item: BoardItem) => void
}

export default ({ item, activeId, index, longPressIndex, onBoundChange, onShowMenu }: ListItemProps) => {
  const theme = useTheme()
  const buttonRef = useRef<BtnType>(null)

  const setPosition = useCallback(() => {
    if (buttonRef.current?.measure) {
      buttonRef.current.measure((fx, fy, width, height, px, py) => {
        // console.log(fx, fy, width, height, px, py)
        onShowMenu(item.id, item.name, index, { x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
      })
    }
  }, [index, item, onShowMenu])

  const active = activeId == item.id

  return (
    <Button
      ref={buttonRef}
      style={{
        ...styles.button,
        backgroundColor: index == longPressIndex
          ? theme['c-button-background-active']
          : active
            ? theme['c-primary-alpha-900']
            : undefined,
      }}
      key={item.id} onLongPress={setPosition}
      onPress={() => { onBoundChange(item) }}
    >
      {
        active
          ? <Icon style={styles.listActiveIcon} name="chevron-right" size={11} color={theme['c-primary']} />
          : null
      }
      <Text
        style={[styles.listName, active && styles.listNameActive]}
        size={14}
        textBreakStrategy="simple"
        color={active ? theme['c-primary-dark-100'] : theme['c-font']}
        numberOfLines={1}
      >{item.name}</Text>
    </Button>
  )
}

const styles = createStyle({
  button: {
    marginHorizontal: 8,
    marginVertical: 2,
    paddingLeft: 10,
    paddingRight: 12,
    paddingTop: 11,
    paddingBottom: 11,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  listActiveIcon: {
    marginRight: 4,
    textAlign: 'center',
  },
  listName: {
    flex: 1,
    fontWeight: '500',
  },
  listNameActive: {
    fontWeight: '700',
  },
})
