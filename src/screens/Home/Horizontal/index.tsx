import { memo } from 'react'
import { View } from 'react-native'
import Aside from './Aside'
import PlayerBar from '@/components/player/PlayerBar'
import StatusBar from '@/components/common/StatusBar'
import HomeAuraBackdrop from '../Vertical/HomeAuraBackdrop'
import Header from './Header'
import Main from './Main'
import { useNavActiveId } from '@/store/common/hook'
import { createStyle } from '@/utils/tools'

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'row',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
  },
  playerWrap: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
})

const HorizontalPlayerDock = memo(() => {
  const activeId = useNavActiveId()
  if (activeId === 'nav_setting') return null
  return (
    <View style={styles.playerWrap}>
      <PlayerBar isHome />
    </View>
  )
})

export default () => {
  return (
    <>
      <StatusBar />
      <View style={styles.container}>
        <HomeAuraBackdrop />
        <Aside />
        <View style={styles.content}>
          <Header />
          <Main />
          <HorizontalPlayerDock />
        </View>
      </View>
    </>
  )
}
