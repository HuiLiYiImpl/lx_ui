import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { type BoardItem } from '@/store/leaderboard/state'
import { useTheme } from '@/store/theme/hook'

export interface ActiveListNameType {
  setBoards: (list: BoardItem[], activeId: string) => void
}

export default forwardRef<ActiveListNameType, {
  onSelectBoard: (boardId: string) => void
  onShowBound: () => void
}>(({ onSelectBoard, onShowBound }, ref) => {
      const theme = useTheme()
      const scrollRef = useRef<ScrollView>(null)
      const [boards, setBoardsState] = useState<BoardItem[]>([])
      const [activeId, setActiveId] = useState('')

      useImperativeHandle(ref, () => ({
        setBoards(list, nextActiveId) {
          setBoardsState(list)
          setActiveId(nextActiveId)
        },
      }), [])

      if (!boards.length) return null

      const activeColor = theme.isDark ? '#FFFFFF' : '#111218'
      const inactiveColor = theme.isDark ? 'rgba(255, 255, 255, 0.44)' : 'rgba(17, 18, 24, 0.38)'
      const activeBg = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)'
      const activeBorder = theme.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.85)'

      return (
    <View style={styles.row}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
        style={styles.scroll}
      >
        {boards.map(item => {
          const selected = item.id === activeId
          return (
            <TouchableOpacity
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              style={[styles.tab, selected && [styles.tabActive, { backgroundColor: activeBg, borderColor: activeBorder }]]}
              onPress={() => {
                if (selected) return
                setActiveId(item.id)
                onSelectBoard(item.id)
              }}
            >
              <Text
                size={15}
                color={selected ? activeColor : inactiveColor}
                style={selected ? styles.labelActive : styles.label}
              >{item.name}</Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      <SpringPressable
        accessibilityRole="button"
        scaleTo={0.90}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        onPress={onShowBound}
        style={styles.moreWrap}
      >
        <GlassSurface variant="circle" borderRadius={16} liveBlur={false} glowColor={theme['c-primary']} glowIntensity={0.44} style={styles.moreBtn}>
          <Icon name="menu" rawSize={13} color={activeColor} />
        </GlassSurface>
      </SpringPressable>
    </View>
      )
    })

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 6,
  },
  scroll: {
    flex: 1,
  },
  strip: {
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 2,
    gap: 4,
    alignItems: 'center',
  },
  tab: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    justifyContent: 'center',
  },
  tabActive: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  labelActive: {
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  moreWrap: {
    paddingRight: 16,
    paddingLeft: 4,
  },
  moreBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
