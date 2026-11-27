import { memo } from 'react'
import { View, Platform, StyleSheet } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { createStyle } from '@/utils/tools'
import { type ListInfoItem } from '@/store/songlist/state'
import Text from '@/components/common/Text'
import { scaleSizeW } from '@/utils/pixelRatio'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useTheme } from '@/store/theme/hook'
import Image from '@/components/common/Image'
import { SpringPressable } from '@/components/common/Motion'

const gap = scaleSizeW(14)

export default memo(({ item, index, width, showSource, onPress }: {
  item: ListInfoItem
  index: number
  showSource: boolean
  width: number
  onPress: (item: ListInfoItem, index: number) => void
}) => {
  const theme = useTheme()
  const itemWidth = width - gap
  const cardHeight = Math.round(itemWidth * 1.14)
  const gradId = `slCard_${index % 24}`
  const handlePress = () => {
    onPress(item, index)
  }
  return (
    item.source
      ? (
          <SpringPressable scaleTo={0.96} style={{ ...styles.listItem, width: itemWidth }}
            onPress={handlePress} accessibilityRole="button" accessibilityLabel={item.name}>
            <View style={{
              ...styles.card,
              width: itemWidth,
              height: cardHeight,
              backgroundColor: theme.isDark ? '#1B1D29' : '#ECEEF6',
              borderColor: theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)',
            }}>
              <Image
                url={item.img}
                nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_from_${item.id}`}
                style={StyleSheet.absoluteFill}
              />
              <Svg pointerEvents="none" width={itemWidth} height={cardHeight} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#0E1018" stopOpacity={0.04} />
                    <Stop offset="0.52" stopColor="#121520" stopOpacity={0.14} />
                    <Stop offset="1" stopColor="#0E1018" stopOpacity={0.84} />
                  </LinearGradient>
                </Defs>
                <Rect width={itemWidth} height={cardHeight} fill={`url(#${gradId})`} />
              </Svg>
              {showSource ? <Text style={styles.sourceLabel} size={9.5} color="#FFFFFF">{item.source}</Text> : null}
              <View style={styles.footer}>
                <Text size={13} color="#FFFFFF" style={styles.listItemTitle} numberOfLines={2}>{item.name}</Text>
              </View>
            </View>
          </SpringPressable>
        )
      : <View style={{ ...styles.listItem, width: itemWidth }} />
  )
})

const styles = createStyle({
  listItem: {
    marginHorizontal: 7,
    marginVertical: 8,
  },
  card: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  sourceLabel: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    position: 'absolute',
    top: 8,
    right: 8,
    borderRadius: 9,
    overflow: 'hidden',
    fontWeight: '700',
    backgroundColor: 'rgba(20, 22, 32, 0.56)',
  },
  footer: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    paddingTop: 6,
  },
  listItemTitle: {
    fontWeight: '700',
    letterSpacing: -0.15,
    textShadowColor: 'rgba(0, 0, 0, 0.28)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
})
