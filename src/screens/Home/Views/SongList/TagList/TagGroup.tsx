import { StyleSheet, View } from 'react-native'

import { SpringPressable } from '@/components/common/Motion'
import { type TagInfoItem } from '@/store/songlist/state'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'

export interface TagGroupProps {
  name: string
  list: TagInfoItem[]
  onTagChange: (name: string, id: string) => void
  activeId: string
}

export default ({ name, list, onTagChange, activeId }: TagGroupProps) => {
  const theme = useTheme()
  const activeTextColor = theme.isDark ? theme['c-000'] : '#FFFFFF'

  return (
    <View style={styles.group}>
      {
        name
          ? <Text size={13} style={styles.tagTypeTitle} color={theme['c-550']}>{name}</Text>
          : null
      }
      <View style={styles.tagTypeList}>
        {list.map(item => (
          activeId == item.id
            ? (
                <View style={[styles.tagButton, { backgroundColor: theme['c-primary'], borderColor: theme['c-primary'] }]} key={item.id}>
                  <Text style={styles.tagButtonTextActive} color={activeTextColor}>{item.name}</Text>
                </View>
              )
            : (
                <SpringPressable
                  scaleTo={0.94}
                  style={[styles.tagButton, { backgroundColor: theme['c-primary-alpha-900'], borderColor: theme['c-primary-alpha-800'] }]}
                  key={item.id}
                  onPress={() => { onTagChange(item.name, item.id) }}
                >
                  <Text style={styles.tagButtonText} color={theme['c-font']}>{item.name}</Text>
                </SpringPressable>
              )

        ))}
      </View>
    </View>
  )
}

const styles = createStyle({
  group: {
    marginBottom: 6,
  },
  tagTypeTitle: {
    marginTop: 14,
    marginBottom: 10,
    fontWeight: '600',
  },
  tagTypeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagButton: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tagButtonText: {
    fontSize: 13,
    fontWeight: '500',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  tagButtonTextActive: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
})
