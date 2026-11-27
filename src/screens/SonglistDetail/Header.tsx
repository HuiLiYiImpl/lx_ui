import { forwardRef, memo, useEffect, useImperativeHandle, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import ButtonBar from './ActionBar'
import { GlassSurface } from '@/components/common/GlassSurface'
import { useNavigationComponentDidAppear } from '@/navigation'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { scaleSizeW } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import Text, { AnimatedText } from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import Image from '@/components/common/Image'
import { useListInfo } from './state'
import { useAnimateOnecNumber } from '@/utils/hooks/useAnimateNumber'
import { useStatusbarHeight } from '@/store/common/hook'

const IMAGE_WIDTH = scaleSizeW(70)

const CountText = memo(({ count }: { count: string }) => {
  const [animFade] = useAnimateOnecNumber(0, 1, 250, false)
  const [animTranslateY] = useAnimateOnecNumber(10, 0, 250, false)
  return (
    <AnimatedText style={{
      ...styles.playCount,
      opacity: animFade,
      transform: [
        { translateY: animTranslateY },
      ],
    }} numberOfLines={ 1 }>{count}</AnimatedText>
  )
}, (prevProps, nextProps) => {
  return true
})

const Pic = ({ componentId, playCount, imgUrl }: {
  componentId: string
  playCount: string
  imgUrl?: string
}) => {
  const [pic, setPic] = useState(imgUrl)
  const [animated, setAnimated] = useState(false)
  const info = useListInfo()
  useEffect(() => {
    if (animated) setPic(imgUrl)
  }, [imgUrl, animated])

  useNavigationComponentDidAppear(componentId, () => {
    setAnimated(true)
  })

  return (
    <View style={{ ...styles.listItemImg, width: IMAGE_WIDTH, height: IMAGE_WIDTH }}>
      <Image nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_to_${info.id}`} url={pic} style={{ flex: 1, borderRadius: 12 }} />
      {
        playCount && animated ? <CountText count={playCount} /> : null
      }
    </View>
  )
}

export interface HeaderProps {
  componentId: string
}

export interface HeaderType {
  setInfo: (info: DetailInfo) => void
}
export interface DetailInfo {
  name: string
  desc: string
  playCount: string
  imgUrl?: string
}

export default forwardRef<HeaderType, HeaderProps>(({ componentId }: { componentId: string }, ref) => {
  const statusBarHeight = useStatusbarHeight()
  const theme = useTheme()
  const info = useListInfo()
  const [detailInfo, setDetailInfo] = useState<DetailInfo>({ name: '', desc: '', playCount: '', imgUrl: info.img })

  useImperativeHandle(ref, () => ({
    setInfo(info) {
      setDetailInfo(info)
    },
  }), [])

  const separatorColor = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(60, 60, 67, 0.08)'

  return (
    <View style={{ ...styles.container, paddingTop: statusBarHeight + 6, borderBottomColor: separatorColor }}>
      <GlassSurface variant="card" borderRadius={22} liveBlur={false} style={styles.summary}>
        <Pic componentId={componentId} playCount={detailInfo.playCount} imgUrl={detailInfo.imgUrl} />
        <View style={styles.title} nativeID={NAV_SHEAR_NATIVE_IDS.songlistDetail_title}>
          <Text size={18} numberOfLines={2} style={styles.titleText}>{detailInfo.name || info.name}</Text>
          <View style={{ flexGrow: 0, flexShrink: 1 }}>
            <Text size={12.5} color={theme['c-550']} numberOfLines={ 4 }>{detailInfo.desc}</Text>
          </View>
        </View>
      </GlassSurface>
      <ButtonBar />
    </View>
  )
})

const styles = createStyle({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 6,
    padding: 14,
    gap: 14,
  },
  title: { flex: 1, gap: 4 },
  titleText: { fontWeight: '700', letterSpacing: -0.3 },
  container: {
    flexDirection: 'column',
    flexWrap: 'nowrap',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listItemImg: {
    flexGrow: 0,
    flexShrink: 0,
    overflow: 'hidden',
    borderRadius: 12,
  },
  playCount: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    fontSize: 11,
    fontWeight: '600',
    paddingLeft: 4,
    paddingRight: 4,
    paddingVertical: 1,
    backgroundColor: 'rgba(28, 28, 34, 0.68)',
    color: '#F5F5F7',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
})
