import { forwardRef, useImperativeHandle, useRef } from 'react'
import { View, ScrollView } from 'react-native'
import Dialog, { type DialogType } from './Dialog'
import { GlassSurface } from './GlassSurface'
import { SpringPressable } from './Motion'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang/index'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'

const styles = createStyle({
  main: {
    flexShrink: 1,
    marginTop: 14,
    marginLeft: 6,
    marginRight: 6,
    marginBottom: 18,
  },
  content: {
    flexGrow: 0,
    paddingLeft: 12,
    paddingRight: 12,
  },
  btns: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  btnsReversedDirection: {
    flexDirection: 'row-reverse',
  },
  btnWrap: {
    flex: 1,
  },
  btn: {
    minHeight: 42,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontWeight: '600',
  },
  confirmText: {
    fontWeight: '700',
  },
})

export interface ConfirmAlertProps {
  onCancel?: () => void
  onHide?: () => void
  onConfirm?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  title?: string
  text?: string
  cancelText?: string
  confirmText?: string
  showConfirm?: boolean
  disabledConfirm?: boolean
  reverseBtn?: boolean
  children?: React.ReactNode | React.ReactNode[]
}

export interface ConfirmAlertType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<ConfirmAlertType, ConfirmAlertProps>(({
  onHide,
  onCancel,
  onConfirm = () => {},
  keyHide,
  bgHide,
  closeBtn,
  title = '',
  text = '',
  cancelText = '',
  confirmText = '',
  showConfirm = true,
  disabledConfirm = false,
  children,
  reverseBtn = false,
}: ConfirmAlertProps, ref) => {
  const theme = useTheme()
  const t = useI18n()

  const dialogRef = useRef<DialogType>(null)

  useImperativeHandle(ref, () => ({
    setVisible(visible: boolean) {
      dialogRef.current?.setVisible(visible)
    },
  }))

  const handleCancel = () => {
    onCancel?.()
    dialogRef.current?.setVisible(false)
  }

  const confirmTextColor = theme.isDark ? theme['c-000'] : '#FFFFFF'

  return (
    <Dialog onHide={onHide} keyHide={keyHide} bgHide={bgHide} closeBtn={closeBtn} title={title} ref={dialogRef}>
      <View style={styles.main}>
        <ScrollView style={styles.content} keyboardShouldPersistTaps={'always'}>
          {children ?? <Text size={14.5}>{text}</Text>}
        </ScrollView>
      </View>
      <View style={[styles.btns, reverseBtn && styles.btnsReversedDirection]}>
        <View style={styles.btnWrap}>
          <SpringPressable scaleTo={0.95} onPress={handleCancel}>
            <GlassSurface
              variant="pill"
              borderRadius={14}
              liveBlur={false}
              glowColor={theme['c-primary']}
              glowIntensity={0.38}
              style={styles.btn}
            >
              <Text size={14} style={styles.btnText} color={theme['c-primary-dark-100']}>{cancelText || t('cancel')}</Text>
            </GlassSurface>
          </SpringPressable>
        </View>
        {showConfirm
          ? (
              <View style={styles.btnWrap}>
                <SpringPressable
                  scaleTo={0.95}
                  disabled={disabledConfirm}
                  style={{ opacity: disabledConfirm ? 0.45 : 1 }}
                  onPress={onConfirm}
                >
                  <GlassSurface
                    variant="pill"
                    borderRadius={14}
                    liveBlur={false}
                    tintColor={theme['c-primary']}
                    borderColor="rgba(255, 255, 255, 0.24)"
                    highlightColor="rgba(255, 255, 255, 0.62)"
                    glowColor={theme['c-primary']}
                    glowIntensity={0.78}
                    style={styles.btn}
                  >
                    <Text size={14} style={styles.confirmText} color={confirmTextColor}>{confirmText || t('confirm')}</Text>
                  </GlassSurface>
                </SpringPressable>
              </View>
            )
          : null}
      </View>
    </Dialog>
  )
})
