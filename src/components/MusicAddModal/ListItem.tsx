import { StyleSheet, View } from 'react-native'
import { SpringPressable } from '@/components/common/Motion'
import Text from '@/components/common/Text'
import { createStyle, toast } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useMusicExistsList } from '@/store/list/hook'

export default ({ listInfo, onPress, musicInfo, width }: {
  listInfo: LX.List.MyListInfo
  onPress: (listInfo: LX.List.MyListInfo) => void
  musicInfo: LX.Music.MusicInfo
  width: number
}) => {
  const theme = useTheme()
  const isExists = useMusicExistsList(listInfo, musicInfo)

  const handlePress = () => {
    if (isExists) {
      toast(global.i18n.t('list_add_tip_exists'))
      return
    }
    onPress(listInfo)
  }

  return (
    <View style={{ ...styles.listItem, width }}>
      <SpringPressable
        scaleTo={0.95}
        style={[
          styles.button,
          {
            backgroundColor: theme['c-primary-alpha-900'],
            borderColor: theme['c-primary-alpha-800'],
            opacity: isExists ? 0.42 : 1,
          },
        ]}
        onPress={handlePress}
      >
        <Text numberOfLines={1} size={13.5} style={styles.text} color={theme['c-primary-dark-100']}>{listInfo.name}</Text>
      </SpringPressable>
    </View>
  )
}

export const styles = createStyle({
  listItem: {
    paddingRight: 10,
  },
  button: {
    height: 44,
    paddingLeft: 12,
    paddingRight: 12,
    marginBottom: 10,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    fontWeight: '600',
  },
})
