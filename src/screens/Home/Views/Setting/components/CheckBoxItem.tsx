import { memo } from 'react'
import { Pressable, StyleSheet, Switch, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { tipDialog } from '@/utils/tools'

interface Props {
  check: boolean
  label: string
  onChange: (check: boolean) => void
  disabled?: boolean
  helpTitle?: string
  helpDesc?: string
}

export default memo(({ check, label, onChange, disabled, helpTitle, helpDesc }: Props) => {
  const t = useI18n()
  const theme = useTheme()

  const offTrackColor = theme.isDark ? '#39393D' : '#E5E5EA'
  const separatorColor = theme.isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(60, 60, 67, 0.12)'

  return (
    <View style={[styles.row, { borderBottomColor: separatorColor }]}>
      <Pressable accessible={false} importantForAccessibility="no-hide-descendants" disabled={disabled}
        style={styles.label} onPress={() => { onChange(!check) }}>
        <Text size={14.5} color={disabled ? theme['c-400'] : theme['c-font']}>{label}</Text>
      </Pressable>
      {(helpTitle ?? helpDesc)
        ? (
            <Pressable accessibilityRole="button" accessibilityLabel={helpTitle ?? helpDesc}
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }} style={styles.help}
              onPress={() => { void tipDialog({ title: helpTitle ?? '', message: helpDesc, btnText: t('understand') }) }}>
              <Icon name="help" rawSize={17} color={theme['c-450']} />
            </Pressable>
          )
        : null}
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        value={check}
        onValueChange={onChange}
        trackColor={{ false: offTrackColor, true: theme['c-primary'] }}
        ios_backgroundColor={offTrackColor}
        thumbColor="#FFFFFF"
        style={styles.switch}
      />
    </View>
  )
})

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 2,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  label: { flex: 1, minHeight: 48, justifyContent: 'center', paddingVertical: 8 },
  help: { width: 36, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  switch: { minHeight: 44 },
})
