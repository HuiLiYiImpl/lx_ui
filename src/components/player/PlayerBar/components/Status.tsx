import { useLrcPlay } from '@/plugins/lyric'
import { useIsPlay, useStatusText } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'

export default ({ autoUpdate }: { autoUpdate: boolean }) => {
  const { text } = useLrcPlay(autoUpdate)
  const statusText = useStatusText()
  const isPlay = useIsPlay()
  const theme = useTheme()

  const status = isPlay ? text : statusText
  const color = theme.isDark ? 'rgba(235, 235, 245, 0.58)' : 'rgba(17, 18, 24, 0.52)'

  return <Text numberOfLines={1} size={10.5} color={color}>{status}</Text>
}
