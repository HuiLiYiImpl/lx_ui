import { useCallback } from 'react'
import { StyleSheet } from 'react-native'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import Image from '@/components/common/Image'
import { setLoadErrorPicUrl, setMusicInfo } from '@/core/player/playInfo'

const styles = StyleSheet.create({
  image: {
    width: 39,
    height: 39,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
  },
})

export default () => {
  const musicInfo = usePlayerMusicInfo()
  const theme = useTheme()

  const handleError = useCallback((url: string | number) => {
    setLoadErrorPicUrl(url as string)
    setMusicInfo({
      pic: null,
    })
  }, [])

  return (
    <Image
      url={musicInfo.pic}
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic}
      style={[
        styles.image,
        { borderColor: theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 18, 24, 0.08)' },
      ]}
      onError={handleError}
    />
  )
}
