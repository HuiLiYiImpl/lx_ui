import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import { GlassSurface } from '@/components/common/GlassSurface'
import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { clearListDetail, getListDetail, setListDetail, setListDetailInfo } from '@/core/leaderboard'
import { useI18n } from '@/lang'
import boardState from '@/store/leaderboard/state'
import { useTheme } from '@/store/theme/hook'
import { handlePlay } from './listAction'

export interface MusicListProps {
  onPlayAll?: () => void
}

export interface MusicListType {
  loadList: (source: LX.OnlineSource, listId: string) => void
}

const CARD_W = 196
const CARD_H = 236
const TOP_COUNT = 5

const TopTrackCard = memo(({
  item,
  rank,
  onPress,
  onShowMenu,
}: {
  item: LX.Music.MusicInfoOnline
  rank: number
  onPress: () => void
  onShowMenu: (position: { x: number, y: number, w: number, h: number }) => void
}) => {
  const theme = useTheme()
  const menuBtnRef = useRef<TouchableOpacity>(null)
  const gradId = `topCardScrim_${rank}`

  const handleMenu = () => {
    menuBtnRef.current?.measure?.((fx, fy, width, height, px, py) => {
      onShowMenu({ x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
    })
  }

  return (
    <SpringPressable scaleTo={0.96} onPress={onPress} onLongPress={handleMenu} style={styles.cardShadow}>
      <View style={[styles.card, { backgroundColor: theme.isDark ? '#1B1D29' : '#E8EAF2' }]}>
        <Image url={item.meta.picUrl} style={StyleSheet.absoluteFill} />
        <Svg pointerEvents="none" width={CARD_W} height={CARD_H} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#0E1018" stopOpacity={0.28} />
              <Stop offset="0.34" stopColor="#0E1018" stopOpacity={0.04} />
              <Stop offset="0.62" stopColor="#141822" stopOpacity={0.42} />
              <Stop offset="1" stopColor="#10131C" stopOpacity={0.86} />
            </LinearGradient>
          </Defs>
          <Rect width={CARD_W} height={CARD_H} fill={`url(#${gradId})`} />
        </Svg>
        <View style={styles.cardTopRow}>
          <Text size={36} color="#FFFFFF" style={styles.rank}>{rank}</Text>
          <TouchableOpacity
            ref={menuBtnRef}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={handleMenu}
            style={styles.cardMenuBtn}
          >
            <Icon name="dots-vertical" rawSize={13} color="rgba(255, 255, 255, 0.92)" />
          </TouchableOpacity>
        </View>
        <View style={styles.cardFooter}>
          <Text size={15} color="#FFFFFF" numberOfLines={1} style={styles.cardTitle}>{item.name}</Text>
          <Text size={12} color="rgba(255, 255, 255, 0.78)" numberOfLines={1} style={styles.cardSinger}>{item.singer}</Text>
        </View>
      </View>
    </SpringPressable>
  )
})

const TopTracksCarousel = memo(({
  items,
  hasMoreList,
  onPlayIndex,
  onPlayAll,
  onShowCardMenu,
}: {
  items: LX.Music.MusicInfoOnline[]
  hasMoreList: boolean
  onPlayIndex: (index: number) => void
  onPlayAll?: () => void
  onShowCardMenu: (item: LX.Music.MusicInfoOnline, index: number, position: { x: number, y: number, w: number, h: number }) => void
}) => {
  const theme = useTheme()
  const t = useI18n()
  if (!items.length) return null

  const inkColor = theme.isDark ? '#F5F5F7' : '#111218'

  return (
    <View style={styles.carouselSection}>
      <View style={styles.sectionHeader}>
        <Text size={18} color={inkColor} style={styles.sectionTitle}>榜首精选</Text>
        {onPlayAll
          ? (
              <SpringPressable accessibilityRole="button" scaleTo={0.93} onPress={onPlayAll}>
                <GlassSurface
                  variant="pill"
                  borderRadius={16}
                  liveBlur={false}
                  glowColor={theme['c-primary']}
                  glowIntensity={0.55}
                  style={styles.playAllPill}
                >
                  <Icon name="play" rawSize={12} color={theme['c-primary']} />
                  <Text size={12.5} color={inkColor} style={styles.playAllText}>{t('play_all')}</Text>
                </GlassSurface>
              </SpringPressable>
            )
          : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_W + 12}
        contentContainerStyle={styles.carouselContent}
      >
        {items.map((item, idx) => (
          <TopTrackCard
            key={item.id}
            item={item}
            rank={idx + 1}
            onPress={() => { onPlayIndex(idx) }}
            onShowMenu={pos => { onShowCardMenu(item, idx, pos) }}
          />
        ))}
      </ScrollView>
      {hasMoreList
        ? (
            <View style={styles.listSectionHeader}>
              <Text size={17} color={inkColor} style={styles.sectionTitle}>更多热门</Text>
            </View>
          )
        : null}
    </View>
  )
})

export default forwardRef<MusicListType, MusicListProps>(({ onPlayAll }, ref) => {
  const listRef = useRef<OnlineListType>(null)
  const isUnmountedRef = useRef(false)
  const [topTracks, setTopTracks] = useState<LX.Music.MusicInfoOnline[]>([])
  const [hasMoreList, setHasMoreList] = useState(false)

  const syncTopTracks = useCallback((list: LX.Music.MusicInfoOnline[]) => {
    setTopTracks(list.slice(0, TOP_COUNT))
    setHasMoreList(list.length > TOP_COUNT)
  }, [])

  useImperativeHandle(ref, () => ({
    async loadList(source, id) {
      const listDetailInfo = boardState.listDetailInfo
      listRef.current?.setList([])
      syncTopTracks([])
      if (listDetailInfo.id == id && listDetailInfo.source == source && listDetailInfo.list.length) {
        requestAnimationFrame(() => {
          listRef.current?.setList(listDetailInfo.list)
          syncTopTracks(listDetailInfo.list)
        })
      } else {
        listRef.current?.setStatus('loading')
        const page = 1
        setListDetailInfo(id)
        return getListDetail(id, page).then((listDetail) => {
          const result = setListDetail(listDetail, id, page)
          if (isUnmountedRef.current) return
          requestAnimationFrame(() => {
            listRef.current?.setList(result.list)
            syncTopTracks(result.list)
            listRef.current?.setStatus(boardState.listDetailInfo.maxPage <= page ? 'end' : 'idle')
          })
        }).catch(() => {
          if (boardState.listDetailInfo.list.length && page == 1) clearListDetail()
          listRef.current?.setStatus('error')
        })
      }
    },
  }), [syncTopTracks])

  useEffect(() => {
    isUnmountedRef.current = false
    return () => {
      isUnmountedRef.current = true
    }
  }, [])

  const handlePlayList = useCallback<NonNullable<OnlineListProps['onPlayList']>>((index) => {
    const listDetailInfo = boardState.listDetailInfo
    void handlePlay(listDetailInfo.id, listDetailInfo.list, index)
  }, [])

  const handleShowCardMenu = useCallback((item: LX.Music.MusicInfoOnline, index: number, position: { x: number, y: number, w: number, h: number }) => {
    listRef.current?.showMenuAt(item, index, position)
  }, [])

  const handleRefresh: OnlineListProps['onRefresh'] = () => {
    const page = 1
    listRef.current?.setStatus('refreshing')
    getListDetail(boardState.listDetailInfo.id, page, true).then((listDetail) => {
      const result = setListDetail(listDetail, boardState.listDetailInfo.id, page)
      if (isUnmountedRef.current) return
      listRef.current?.setList(result.list)
      syncTopTracks(result.list)
      listRef.current?.setStatus(boardState.listDetailInfo.maxPage <= page ? 'end' : 'idle')
    }).catch(() => {
      if (boardState.listDetailInfo.list.length && page == 1) clearListDetail()
      listRef.current?.setStatus('error')
    })
  }

  const handleLoadMore: OnlineListProps['onLoadMore'] = () => {
    listRef.current?.setStatus('loading')
    const page = boardState.listDetailInfo.list.length ? boardState.listDetailInfo.page + 1 : 1
    getListDetail(boardState.listDetailInfo.id, page).then((listDetail) => {
      const result = setListDetail(listDetail, boardState.listDetailInfo.id, page)
      if (isUnmountedRef.current) return
      listRef.current?.setList(result.list, true)
      listRef.current?.setStatus(boardState.listDetailInfo.maxPage <= page ? 'end' : 'idle')
    }).catch(() => {
      if (boardState.listDetailInfo.list.length && page == 1) clearListDetail()
      listRef.current?.setStatus('error')
    })
  }

  const headerComponent = useMemo(
    () => (
      <TopTracksCarousel
        items={topTracks}
        hasMoreList={hasMoreList}
        onPlayIndex={handlePlayList}
        onPlayAll={onPlayAll}
        onShowCardMenu={handleShowCardMenu}
      />
    ),
    [topTracks, hasMoreList, handlePlayList, onPlayAll, handleShowCardMenu],
  )

  return <OnlineList
    ref={listRef}
    onPlayList={handlePlayList}
    onRefresh={handleRefresh}
    onLoadMore={handleLoadMore}
    ListHeaderComponent={headerComponent}
    skipFirstCount={TOP_COUNT}
    checkHomePagerIdle
    rowType='medium'
   />
})

const styles = StyleSheet.create({
  carouselSection: {
    paddingTop: 4,
    paddingBottom: 6,
  },
  sectionHeader: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  listSectionHeader: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontWeight: '800',
    letterSpacing: -0.45,
  },
  playAllPill: {
    height: 32,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  playAllText: {
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  carouselContent: {
    paddingHorizontal: 18,
    gap: 12,
    paddingBottom: 6,
  },
  cardShadow: {
    borderRadius: 22,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardMenuBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(18, 20, 28, 0.38)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank: {
    fontWeight: '800',
    letterSpacing: -1,
    textShadowColor: 'rgba(0, 0, 0, 0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  cardFooter: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingBottom: 2,
  },
  cardTitle: {
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  cardSinger: {
    fontWeight: '500',
    textAlign: 'center',
  },
})
